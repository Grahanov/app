import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

/**
 * Determine the pricing tier for a category based on current date.
 * Returns 'EARLY_BIRD', 'LATE', or 'REGULAR'.
 */
function getPricingTier(category) {
  const now = Date.now()
  if (category.earlyBirdUntil && now < new Date(category.earlyBirdUntil).getTime()) {
    return 'EARLY_BIRD'
  }
  if (category.lateFrom && now >= new Date(category.lateFrom).getTime()) {
    return 'LATE'
  }
  return 'REGULAR'
}

/**
 * Get the current price for a category based on the pricing tier.
 */
function getCurrentPrice(category) {
  const tier = getPricingTier(category)
  if (tier === 'EARLY_BIRD' && category.earlyBirdPrice != null) {
    return category.earlyBirdPrice
  }
  if (tier === 'LATE' && category.latePrice != null) {
    return category.latePrice
  }
  return category.regularPrice
}

// GET /api/events?page=1&limit=10&status=REGISTRATION_OPEN&search=...
export const getEvents = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10))
    const skip = (page - 1) * limit
    const { status, search } = req.query

    const where = {}
    if (status && status !== 'ALL') {
      where.status = status
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { location: { contains: search } },
        { province: { contains: search } },
        { slug: { contains: search } }
      ]
    }

    const [total, events] = await Promise.all([
      prisma.event.count({ where }),
      prisma.event.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { registrations: true }
          },
          categories: {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              distance: true,
              earlyBirdPrice: true,
              earlyBirdUntil: true,
              regularPrice: true,
              latePrice: true,
              lateFrom: true,
              maxParticipants: true,
              currentCount: true,
              currency: true,
            }
          }
        }
      })
    ])

    return successResponse(res, {
      events,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    }, 'Events fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch events', 500)
  }
}

// GET /api/events/:slug
export const getEventBySlug = async (req, res) => {
  try {
    const { slug } = req.params

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { distance: 'asc' }
        }
      }
    })

    if (!event) {
      return errorResponse(res, 'Event not found', 404)
    }

    // Annotate each category with pricing tier and currentPrice
    const categoriesWithPricing = event.categories.map(cat => {
      const pricingTier = getPricingTier(cat)
      const currentPrice = getCurrentPrice(cat)
      return { ...cat, pricingTier, currentPrice }
    })

    return successResponse(res, { event: { ...event, categories: categoriesWithPricing } }, 'Event fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch event', 500)
  }
}

// POST /api/admin/events
export const createEvent = async (req, res) => {
  try {
    const {
      name, slug, description, shortDesc,
      location, locationDetail, province,
      eventDate, startDate, endDate,
      registrationOpenDate, registrationCloseDate,
      registrationStart, registrationEnd,
      status, maxParticipants,
      bannerUrl, logoUrl, imageUrl,
      website, contactEmail, contactPhone, instagramHandle,
      categories
    } = req.body

    if (!name || !slug || !description || !location) {
      return errorResponse(res, 'Missing required event fields: name, slug, description, location', 400)
    }

    const existing = await prisma.event.findUnique({ where: { slug } })
    if (existing) {
      return errorResponse(res, 'Slug already in use', 409)
    }

    const event = await prisma.event.create({
      data: {
        name,
        slug,
        description,
        shortDesc: shortDesc || null,
        location,
        locationDetail: locationDetail || null,
        province: province || null,
        eventDate: eventDate ? new Date(eventDate) : null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        registrationOpenDate: registrationOpenDate ? new Date(registrationOpenDate) : null,
        registrationCloseDate: registrationCloseDate ? new Date(registrationCloseDate) : null,
        registrationStart: registrationStart ? new Date(registrationStart) : null,
        registrationEnd: registrationEnd ? new Date(registrationEnd) : null,
        status: status || 'DRAFT',
        maxParticipants: maxParticipants ? parseInt(maxParticipants) : 0,
        bannerUrl: bannerUrl || null,
        logoUrl: logoUrl || null,
        imageUrl: imageUrl || null,
        website: website || null,
        contactEmail: contactEmail || null,
        contactPhone: contactPhone || null,
        instagramHandle: instagramHandle || null,
        categories: categories && categories.length
          ? {
              create: categories.map(c => ({
                name: c.name,
                description: c.description || null,
                distance: parseFloat(c.distance),
                earlyBirdPrice: c.earlyBirdPrice ? parseInt(c.earlyBirdPrice) : null,
                earlyBirdUntil: c.earlyBirdUntil ? new Date(c.earlyBirdUntil) : null,
                regularPrice: parseInt(c.regularPrice),
                latePrice: c.latePrice ? parseInt(c.latePrice) : null,
                lateFrom: c.lateFrom ? new Date(c.lateFrom) : null,
                currency: c.currency || 'IDR',
                elevationGain: c.elevationGain ? parseInt(c.elevationGain) : null,
                maxParticipants: c.maxParticipants ? parseInt(c.maxParticipants) : 0,
                isActive: c.isActive !== undefined ? c.isActive : true,
              }))
            }
          : undefined
      },
      include: { categories: true }
    })

    return successResponse(res, { event }, 'Event created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create event', 500)
  }
}

// GET /api/admin/events/:id
export const getEventById = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid event id', 400)

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { registrations: true }
        },
        categories: {
          orderBy: { distance: 'asc' }
        }
      }
    })

    if (!event) {
      return errorResponse(res, 'Event not found', 404)
    }

    return successResponse(res, { event }, 'Event fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch event', 500)
  }
}

// PUT /api/admin/events/:id
export const updateEvent = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid event id', 400)

    const existing = await prisma.event.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(res, 'Event not found', 404)
    }

    const {
      name, slug, description, shortDesc,
      location, locationDetail, province,
      eventDate, startDate, endDate,
      registrationOpenDate, registrationCloseDate,
      registrationStart, registrationEnd,
      status, maxParticipants,
      bannerUrl, logoUrl, imageUrl,
      website, contactEmail, contactPhone, instagramHandle,
      categories
    } = req.body

    // Check slug uniqueness if changed
    if (slug && slug !== existing.slug) {
      const slugTaken = await prisma.event.findUnique({ where: { slug } })
      if (slugTaken) {
        return errorResponse(res, 'Slug already in use', 409)
      }
    }

    const data = {}
    if (name !== undefined) data.name = name
    if (slug !== undefined) data.slug = slug
    if (description !== undefined) data.description = description
    if (shortDesc !== undefined) data.shortDesc = shortDesc
    if (location !== undefined) data.location = location
    if (locationDetail !== undefined) data.locationDetail = locationDetail
    if (province !== undefined) data.province = province
    if (eventDate !== undefined) data.eventDate = eventDate ? new Date(eventDate) : null
    if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null
    if (registrationOpenDate !== undefined) data.registrationOpenDate = registrationOpenDate ? new Date(registrationOpenDate) : null
    if (registrationCloseDate !== undefined) data.registrationCloseDate = registrationCloseDate ? new Date(registrationCloseDate) : null
    if (registrationStart !== undefined) data.registrationStart = registrationStart ? new Date(registrationStart) : null
    if (registrationEnd !== undefined) data.registrationEnd = registrationEnd ? new Date(registrationEnd) : null
    if (status !== undefined) data.status = status
    if (maxParticipants !== undefined) data.maxParticipants = parseInt(maxParticipants)
    if (bannerUrl !== undefined) data.bannerUrl = bannerUrl
    if (logoUrl !== undefined) data.logoUrl = logoUrl
    if (imageUrl !== undefined) data.imageUrl = imageUrl
    if (website !== undefined) data.website = website
    if (contactEmail !== undefined) data.contactEmail = contactEmail
    if (contactPhone !== undefined) data.contactPhone = contactPhone
    if (instagramHandle !== undefined) data.instagramHandle = instagramHandle

    // Update event record
    const event = await prisma.event.update({
      where: { id },
      data,
      include: { categories: true }
    })

    // Upsert categories if provided
    if (Array.isArray(categories)) {
      for (const c of categories) {
        const catData = {
          name: c.name,
          description: c.description || null,
          distance: parseFloat(c.distance),
          earlyBirdPrice: c.earlyBirdPrice ? parseInt(c.earlyBirdPrice) : null,
          earlyBirdUntil: c.earlyBirdUntil ? new Date(c.earlyBirdUntil) : null,
          regularPrice: parseInt(c.regularPrice),
          latePrice: c.latePrice ? parseInt(c.latePrice) : null,
          lateFrom: c.lateFrom ? new Date(c.lateFrom) : null,
          currency: c.currency || 'IDR',
          elevationGain: c.elevationGain ? parseInt(c.elevationGain) : null,
          maxParticipants: c.maxParticipants ? parseInt(c.maxParticipants) : 0,
          isActive: c.isActive !== undefined ? c.isActive : true,
        }

        if (c.id && !String(c.id).startsWith('temp-')) {
          await prisma.eventCategory.update({
            where: { id: parseInt(c.id) },
            data: catData
          })
        } else {
          await prisma.eventCategory.create({
            data: {
              ...catData,
              eventId: id
            }
          })
        }
      }
    }

    const updatedWithCats = await prisma.event.findUnique({
      where: { id },
      include: {
        _count: { select: { registrations: true } },
        categories: { where: { isActive: true } }
      }
    })

    return successResponse(res, { event: updatedWithCats }, 'Event updated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update event', 500)
  }
}

// DELETE /api/admin/events/:eventId/categories/:categoryId
export const deleteEventCategory = async (req, res) => {
  try {
    const categoryId = parseInt(req.params.categoryId)
    if (isNaN(categoryId)) return errorResponse(res, 'Invalid category id', 400)

    const existing = await prisma.eventCategory.findUnique({ where: { id: categoryId } })
    if (!existing) return errorResponse(res, 'Category not found', 404)

    // Soft delete or hard delete if no registrations
    const regCount = await prisma.registration.count({ where: { categoryId } })
    if (regCount > 0) {
      await prisma.eventCategory.update({
        where: { id: categoryId },
        data: { isActive: false }
      })
      return successResponse(res, null, 'Category archived (has registrations)')
    }

    await prisma.eventCategory.delete({ where: { id: categoryId } })
    return successResponse(res, null, 'Category deleted')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to delete category', 500)
  }
}

// DELETE /api/admin/events/:id
export const deleteEvent = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid event id', 400)

    const existing = await prisma.event.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(res, 'Event not found', 404)
    }

    // Block deletion if any non-CANCELLED registrations exist
    const activeRegistrations = await prisma.registration.count({
      where: { eventId: id, status: { not: 'CANCELLED' } }
    })

    if (activeRegistrations > 0) {
      return errorResponse(res, `Cannot delete event with ${activeRegistrations} active registration(s). Cancel all registrations first.`, 400)
    }

    await prisma.event.delete({ where: { id } })

    return successResponse(res, null, 'Event deleted')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to delete event', 500)
  }
}
