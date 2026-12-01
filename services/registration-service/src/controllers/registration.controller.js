import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// POST /api/registrations
export const createRegistration = async (req, res) => {
  try {
    const {
      eventId, categoryId,
      fullName, email, phone, dateOfBirth,
      gender, bloodType, emergencyContact, emergencyPhone
    } = req.body

    if (!eventId || !categoryId || !fullName || !email || !phone ||
        !dateOfBirth || !gender || !bloodType || !emergencyContact || !emergencyPhone) {
      return errorResponse(res, 'Missing required registration fields', 400)
    }

    const userId = req.user.id

    // Validate event exists and registration is open
    const event = await prisma.event.findUnique({ where: { id: parseInt(eventId) } })
    if (!event) return errorResponse(res, 'Event not found', 404)

    const now = new Date()
    if (now < event.registrationStart || now > event.registrationEnd) {
      return errorResponse(res, 'Registration is not open for this event', 400)
    }

    // Validate category and quota
    const category = await prisma.eventCategory.findFirst({
      where: { id: parseInt(categoryId), eventId: parseInt(eventId), isActive: true }
    })
    if (!category) return errorResponse(res, 'Category not found or inactive', 404)

    // Check for duplicate registration
    const duplicate = await prisma.registration.findFirst({
      where: { userId, eventId: parseInt(eventId), categoryId: parseInt(categoryId), status: { not: 'CANCELLED' } }
    })
    if (duplicate) return errorResponse(res, 'You are already registered for this category', 409)

    let registrationStatus = 'PENDING'
    if (category.currentQuota >= category.maxQuota) {
      registrationStatus = 'WAITLIST'
    }

    // Create registration and payment in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const registration = await tx.registration.create({
        data: {
          eventId: parseInt(eventId),
          categoryId: parseInt(categoryId),
          userId,
          fullName,
          email,
          phone,
          dateOfBirth: new Date(dateOfBirth),
          gender,
          bloodType,
          emergencyContact,
          emergencyPhone,
          status: registrationStatus
        }
      })

      const payment = await tx.payment.create({
        data: {
          registrationId: registration.id,
          amount: category.price,
          status: 'PENDING'
        }
      })

      // Increment quota only when not waitlisted
      if (registrationStatus !== 'WAITLIST') {
        await tx.eventCategory.update({
          where: { id: category.id },
          data: { currentQuota: { increment: 1 } }
        })
      }

      return { registration, payment }
    })

    return successResponse(res, result, 'Registration created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create registration', 500)
  }
}

// GET /api/registrations/me
export const getMyRegistrations = async (req, res) => {
  try {
    const userId = req.user.id

    const registrations = await prisma.registration.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        event: { select: { id: true, name: true, slug: true, startDate: true, location: true } },
        category: { select: { id: true, name: true, distance: true, price: true } },
        payment: true
      }
    })

    return successResponse(res, { registrations }, 'Registrations fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch registrations', 500)
  }
}

// GET /api/registrations/:id
export const getRegistrationById = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid registration id', 400)

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: {
        event: true,
        category: true,
        payment: true
      }
    })

    if (!registration) return errorResponse(res, 'Registration not found', 404)

    // Allow own registrations or admins
    if (registration.userId !== req.user.id && !['SUPER_ADMIN', 'EVENT_ORGANIZER'].includes(req.user.role)) {
      return errorResponse(res, 'Forbidden', 403)
    }

    return successResponse(res, { registration }, 'Registration fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch registration', 500)
  }
}

// PATCH /api/registrations/:id/status
export const updateStatus = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid registration id', 400)

    const { status, bibNumber } = req.body
    const allowedStatuses = ['PENDING', 'CONFIRMED', 'CANCELLED', 'WAITLIST']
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
