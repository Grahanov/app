import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// POST /api/events
export const createEvent = async (req, res) => {
  try {
    const {
      name, slug, description, location,
      startDate, endDate, registrationStart, registrationEnd,
      status, maxParticipants, imageUrl, categories
    } = req.body

    if (!name || !slug || !description || !location || !startDate || !endDate ||
        !registrationStart || !registrationEnd || !maxParticipants) {
      return errorResponse(res, 'Missing required event fields', 400)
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
        location,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        registrationStart: new Date(registrationStart),
        registrationEnd: new Date(registrationEnd),
        status: status || 'DRAFT',
        maxParticipants: parseInt(maxParticipants),
        imageUrl: imageUrl || null,
        categories: categories && categories.length
          ? {
              create: categories.map(c => ({
                name: c.name,
                description: c.description || null,
                distance: parseFloat(c.distance),
                price: c.price,
                maxQuota: parseInt(c.maxQuota),
                isActive: c.isActive !== undefined ? c.isActive : true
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

// GET /api/events?page=1&limit=10&status=PUBLISHED
export const getEvents = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10))
    const skip = (page - 1) * limit
    const { status } = req.query

    const where = status ? { status } : {}

    const [total, events] = await Promise.all([
      prisma.event.count({ where }),
      prisma.event.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'asc' },
        include: { categories: { where: { isActive: true } } }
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
      include: { categories: { where: { isActive: true } } }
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

// PUT /api/events/:id
export const updateEvent = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid event id', 400)

    const existing = await prisma.event.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse(res, 'Event not found', 404)
    }

    const {
      name, slug, description, location,
      startDate, endDate, registrationStart, registrationEnd,
      status, maxParticipants, imageUrl
    } = req.body

    // If slug changed, check for uniqueness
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
    if (location !== undefined) data.location = location
    if (startDate !== undefined) data.startDate = new Date(startDate)
    if (endDate !== undefined) data.endDate = new Date(endDate)
    if (registrationStart !== undefined) data.registrationStart = new Date(registrationStart)
    if (registrationEnd !== undefined) data.registrationEnd = new Date(registrationEnd)
    if (status !== undefined) data.status = status
    if (maxParticipants !== undefined) data.maxParticipants = parseInt(maxParticipants)
    if (imageUrl !== undefined) data.imageUrl = imageUrl

    const event = await prisma.event.update({
      where: { id },
      data,
      include: { categories: true }
    })

    return successResponse(res, { event }, 'Event updated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update event', 500)
  }
}
