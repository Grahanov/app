import crypto from 'crypto'
import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

/**
 * Generate a registration code like MTC2025-A1B2C3
 */
function generateRegistrationCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  const bytes = crypto.randomBytes(6)
  let code = ''
  for (const byte of bytes) {
    code += chars[byte % chars.length]
  }
  return `MTC2025-${code}`
}

/**
 * Determine pricing tier and return the applicable price.
 */
function detectPricingTier(category) {
  const now = Date.now()
  if (category.earlyBirdUntil && now < new Date(category.earlyBirdUntil).getTime()) {
    return { tier: 'EARLY_BIRD', price: category.earlyBirdPrice ?? category.regularPrice }
  }
  if (category.lateFrom && now >= new Date(category.lateFrom).getTime()) {
    return { tier: 'LATE', price: category.latePrice ?? category.regularPrice }
  }
  return { tier: 'REGULAR', price: category.regularPrice }
}

// POST /api/register
export const createRegistration = async (req, res) => {
  try {
    const {
      eventId, eventSlug, categoryId,
      fullName, email, phone, dateOfBirth, birthDate, gender,
      nationality, idNumber, bloodType,
      address, city, province, postalCode,
      emergencyName, emergencyPhone, emergencyRelation,
      shirtSize, previousRace, estimatedFinish,
      medicalCondition, medicalDetail,
      agreeTerms, agreeHealthDecl,
      promoCode: promoCodeInput,
    } = req.body

    const userId = req.user.id
    const effectiveDob = dateOfBirth || birthDate

    // Validate event (supports eventId or eventSlug)
    let event = null
    const parsedEventId = eventId ? parseInt(eventId) : null
    if (parsedEventId && !isNaN(parsedEventId)) {
      event = await prisma.event.findUnique({
        where: { id: parsedEventId }
      })
    } else if (eventSlug) {
      event = await prisma.event.findUnique({
        where: { slug: eventSlug }
      })
    }
    if (!event) return errorResponse(res, 'Event not found', 404)
    if (event.status !== 'REGISTRATION_OPEN') {
      return errorResponse(res, 'Registration is not open for this event', 400)
    }

    // Validate category
    const category = await prisma.eventCategory.findFirst({
      where: { id: parseInt(categoryId), eventId: event.id, isActive: true }
    })
    if (!category) return errorResponse(res, 'Category not found or inactive', 404)

    // Check quota — add to waitlist if full
    if (category.maxParticipants > 0 && category.currentCount >= category.maxParticipants) {
      // Add to waitlist
      await prisma.waitlist.create({
        data: {
          categoryId: category.id,
          userId,
          email,
          fullName,
        }
      })
      return successResponse(res, { waitlisted: true }, 'Category is full — added to waitlist', 200)
    }

    // Check duplicate: same email + categoryId (non-cancelled)
    const duplicate = await prisma.registration.findFirst({
      where: {
        email,
        categoryId: parseInt(categoryId),
        status: { not: 'CANCELLED' }
      }
    })
    if (duplicate) return errorResponse(res, 'This email is already registered for this category', 409)

    // Detect pricing tier
    const { price: basePrice } = detectPricingTier(category)

    // Validate and apply promo code
    let discount = 0
    let promoCodeRecord = null

    if (promoCodeInput) {
      promoCodeRecord = await prisma.promoCode.findFirst({
        where: {
          code: promoCodeInput,
          isActive: true,
          eventId: event.id,
        }
      })

      if (!promoCodeRecord) {
        return errorResponse(res, 'Invalid or inactive promo code', 400)
      }

      const now = new Date()
      if (now < promoCodeRecord.validFrom || now > promoCodeRecord.validUntil) {
        return errorResponse(res, 'Promo code has expired or is not yet valid', 400)
      }

      if (promoCodeRecord.usedCount >= promoCodeRecord.maxUses) {
        return errorResponse(res, 'Promo code has reached maximum usage', 400)
      }

      if (promoCodeRecord.type === 'PERCENTAGE') {
        discount = Math.round(basePrice * promoCodeRecord.value / 100)
      } else {
        discount = promoCodeRecord.value
      }
    }

    const finalAmount = Math.max(0, basePrice - discount)

    // Generate unique registration code
    let registrationCode
    let codeExists = true
    while (codeExists) {
      registrationCode = generateRegistrationCode()
      const existing = await prisma.registration.findUnique({ where: { registrationCode } })
      codeExists = existing !== null
    }

    // Create registration + payment in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const registration = await tx.registration.create({
        data: {
          eventId: event.id,
          categoryId: parseInt(categoryId),
          userId,
          registrationCode,
          fullName,
          email,
          phone,
          dateOfBirth: new Date(effectiveDob),
          gender,
          nationality: nationality || 'WNI',
          idNumber: idNumber || null,
          bloodType: bloodType || null,
          address: address || null,
          city: city || null,
          province: province || null,
          postalCode: postalCode || null,
          emergencyName: emergencyName || null,
          emergencyPhone: emergencyPhone || null,
          emergencyRelation: emergencyRelation || null,
          shirtSize: shirtSize || null,
          previousRace: previousRace || null,
          estimatedFinish: estimatedFinish || null,
          medicalCondition: Boolean(medicalCondition),
          medicalDetail: medicalDetail || null,
          agreeTerms: Boolean(agreeTerms),
          agreeHealthDecl: Boolean(agreeHealthDecl),
          amount: finalAmount,
          promoCodeId: promoCodeRecord ? promoCodeRecord.id : null,
          discount,
          status: 'PENDING',
        }
      })

      const payment = await tx.payment.create({
        data: {
          registrationId: registration.id,
          amount: finalAmount,
          status: 'PENDING',
        }
      })

      // Increment category count
      await tx.eventCategory.update({
        where: { id: category.id },
        data: { currentCount: { increment: 1 } }
      })

      // Increment promo code usage
      if (promoCodeRecord) {
        await tx.promoCode.update({
          where: { id: promoCodeRecord.id },
          data: { usedCount: { increment: 1 } }
        })
      }

      return { registration, payment }
    })

    return successResponse(res, {
      registrationCode: result.registration.registrationCode,
      registration: result.registration,
      payment: {
        id: result.payment.id,
        amount: result.payment.amount,
        status: result.payment.status,
      }
    }, 'Registration created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create registration', 500)
  }
}

// GET /api/my-registrations
export const getMyRegistrations = async (req, res) => {
  try {
    const userId = req.user.id

    const registrations = await prisma.registration.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        event: {
          select: {
            id: true, name: true, slug: true,
            eventDate: true, location: true,
            bannerUrl: true, logoUrl: true,
          }
        },
        category: {
          select: {
            id: true, name: true, distance: true,
            regularPrice: true, earlyBirdPrice: true, latePrice: true,
          }
        },
        payment: true
      }
    })

    return successResponse(res, { registrations }, 'Registrations fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch registrations', 500)
  }
}

// GET /api/my-registrations/:id
export const getRegistrationById = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid registration id', 400)

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: {
        event: true,
        category: true,
        payment: true,
        promoCode: true
      }
    })

    if (!registration) return errorResponse(res, 'Registration not found', 404)

    // Check ownership or admin role
    if (
      registration.userId !== req.user.id &&
      !['SUPER_ADMIN', 'EVENT_ORGANIZER'].includes(req.user.role)
    ) {
      return errorResponse(res, 'Forbidden', 403)
    }

    return successResponse(res, { registration }, 'Registration fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch registration', 500)
  }
}

// PUT /api/admin/registrations/:id/status
export const updateRegistrationStatus = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid registration id', 400)

    const { status, bibNumber } = req.body
    const allowedStatuses = ['PENDING', 'CONFIRMED', 'CANCELLED', 'WAITLIST', 'WAITING_PAYMENT', 'REJECTED']
    if (!status || !allowedStatuses.includes(status)) {
      return errorResponse(res, `status must be one of: ${allowedStatuses.join(', ')}`, 400)
    }

    const existing = await prisma.registration.findUnique({ where: { id } })
    if (!existing) return errorResponse(res, 'Registration not found', 404)

    const data = { status }
    if (bibNumber !== undefined) data.bibNumber = bibNumber

    const registration = await prisma.registration.update({
      where: { id },
      data,
      include: { payment: true }
    })

    return successResponse(res, { registration }, 'Registration status updated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update registration status', 500)
  }
}

// PUT /api/my-registrations/:id/cancel
export const cancelRegistration = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid registration id', 400)

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: { payment: true }
    })

    if (!registration) return errorResponse(res, 'Registration not found', 404)

    if (registration.userId !== req.user.id) {
      return errorResponse(res, 'Forbidden', 403)
    }

    if (registration.payment && registration.payment.status === 'PAID') {
      return errorResponse(res, 'Cannot cancel a paid registration. Please contact support.', 400)
    }

    const updated = await prisma.registration.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { payment: true }
    })

    return successResponse(res, { registration: updated }, 'Registration cancelled')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to cancel registration', 500)
  }
}

// GET /api/check-duplicate?email=&categoryId=
export const checkDuplicate = async (req, res) => {
  try {
    const { email, categoryId } = req.query

    if (!email || !categoryId) {
      return errorResponse(res, 'email and categoryId are required', 400)
    }

    const existing = await prisma.registration.findFirst({
      where: {
        email,
        categoryId: parseInt(categoryId),
        status: { not: 'CANCELLED' }
      }
    })

    return successResponse(res, { isDuplicate: existing !== null }, 'Duplicate check complete')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to check duplicate', 500)
  }
}

// GET /api/admin/registrations
export const getAllRegistrations = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10))
    const skip = (page - 1) * limit

    const { search, eventId, status, paymentStatus } = req.query

    const where = {}
    if (eventId) {
      where.eventId = parseInt(eventId)
    }
    if (status) {
      where.status = status
    }
    if (paymentStatus) {
      where.payment = { status: paymentStatus }
    }
    if (search && search.trim()) {
      const s = search.trim()
      where.OR = [
        { fullName: { contains: s } },
        { email: { contains: s } },
        { registrationCode: { contains: s } }
      ]
    }

    const [total, registrations] = await Promise.all([
      prisma.registration.count({ where }),
      prisma.registration.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          event: {
            select: {
              id: true,
              name: true,
              slug: true,
              eventDate: true,
              location: true,
            }
          },
          category: {
            select: {
              id: true,
              name: true,
              distance: true,
              regularPrice: true,
            }
          },
          payment: true,
          promoCode: {
            select: {
              id: true,
              code: true,
              type: true,
              value: true,
            }
          }
        }
      })
    ])

    return successResponse(res, {
      registrations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }, 'All registrations fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch admin registrations', 500)
  }
}

// GET /api/admin/export
export const exportRegistrationsCSV = async (req, res) => {
  try {
    const { search, eventId, status, paymentStatus } = req.query

    const where = {}
    if (eventId) {
      where.eventId = parseInt(eventId)
    }
    if (status) {
      where.status = status
    }
    if (paymentStatus) {
      where.payment = { status: paymentStatus }
    }
    if (search && search.trim()) {
      const s = search.trim()
      where.OR = [
        { fullName: { contains: s } },
        { email: { contains: s } },
        { registrationCode: { contains: s } }
      ]
    }

    const registrations = await prisma.registration.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        event: { select: { name: true } },
        category: { select: { name: true, distance: true } },
        payment: true,
      }
    })

    const headers = [
      'Kode Registrasi',
      'Nama Lengkap',
      'Email',
      'No. Telepon',
      'Jenis Kelamin',
      'Event',
      'Kategori',
      'Total Biaya (IDR)',
      'Status Registrasi',
      'Status Pembayaran',
      'No. BIB',
      'Tanggal Daftar'
    ]

    const escapeCsv = (val) => {
      if (val == null) return '""'
      const str = String(val).replace(/"/g, '""')
      return `"${str}"`
    }

    const rows = registrations.map((r) => [
      escapeCsv(r.registrationCode),
      escapeCsv(r.fullName),
      escapeCsv(r.email),
      escapeCsv(r.phone),
      escapeCsv(r.gender),
      escapeCsv(r.event?.name || '-'),
      escapeCsv(r.category?.name || '-'),
      escapeCsv(r.amount),
      escapeCsv(r.status),
      escapeCsv(r.payment?.status || '-'),
      escapeCsv(r.bibNumber || '-'),
      escapeCsv(new Date(r.createdAt).toISOString())
    ].join(','))

    const csvContent = [headers.join(','), ...rows].join('\r\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="registrations-${Date.now()}.csv"`)
    return res.status(200).send(csvContent)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to export registrations CSV', 500)
  }
}

// GET /api/admin/stats
export const getAdminStats = async (req, res) => {
  try {
    const totalRegistrations = await prisma.registration.count()

    const successfulPayments = await prisma.payment.aggregate({
      where: { status: 'PAID' },
      _sum: { amount: true }
    })
    const totalRevenue = successfulPayments._sum.amount || 0

    const activeEvents = await prisma.event.count({
      where: {
        status: { in: ['REGISTRATION_OPEN', 'PUBLISHED'] }
      }
    })

    const totalParticipants = await prisma.user.count({
      where: { role: 'PARTICIPANT' }
    })

    return successResponse(
      res,
      {
        totalRegistrations,
        totalRevenue,
        activeEvents,
        totalParticipants
      },
      'Admin statistics fetched'
    )
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch admin stats', 500)
  }
}
