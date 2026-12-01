import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// ── Collection Slots ──────────────────────────────────────────────────────────

// POST /api/racepack/slots
export const createSlot = async (req, res) => {
  try {
    const { eventId, date, startTime, endTime, location, maxCapacity } = req.body

    if (!eventId || !date || !startTime || !endTime || !location || !maxCapacity) {
      return errorResponse(res, 'Missing required slot fields', 400)
    }

    const slot = await prisma.collectionSlot.create({
      data: {
        eventId: parseInt(eventId),
        date: new Date(date),
        startTime,
        endTime,
        location,
        maxCapacity: parseInt(maxCapacity)
      }
    })

    return successResponse(res, { slot }, 'Collection slot created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create collection slot', 500)
  }
}

// GET /api/racepack/slots?eventId=
export const getSlots = async (req, res) => {
  try {
    const { eventId } = req.query
    const where = eventId ? { eventId: parseInt(eventId) } : {}

    const slots = await prisma.collectionSlot.findMany({
      where,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: {
        _count: { select: { bookings: true } }
      }
    })

    return successResponse(res, { slots }, 'Collection slots fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch collection slots', 500)
  }
}

// GET /api/racepack/slots/:id
export const getSlotById = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid slot id', 400)

    const slot = await prisma.collectionSlot.findUnique({
      where: { id },
      include: {
        bookings: {
          include: { record: true }
        }
      }
    })

    if (!slot) return errorResponse(res, 'Collection slot not found', 404)

    return successResponse(res, { slot }, 'Collection slot fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch collection slot', 500)
  }
}

// ── Bookings ──────────────────────────────────────────────────────────────────

// POST /api/racepack/book
export const bookSlot = async (req, res) => {
  try {
    const { slotId, registrationId } = req.body

    if (!slotId || !registrationId) {
      return errorResponse(res, 'slotId and registrationId are required', 400)
    }

    const userId = req.user.id
    const parsedSlotId = parseInt(slotId)
    const parsedRegId = parseInt(registrationId)

    // Check slot exists and is active
    const slot = await prisma.collectionSlot.findUnique({ where: { id: parsedSlotId } })
    if (!slot) return errorResponse(res, 'Collection slot not found', 404)
    if (!slot.isActive) return errorResponse(res, 'Collection slot is not active', 400)

    // Check capacity
    if (slot.currentBookings >= slot.maxCapacity) {
      return errorResponse(res, 'Collection slot is fully booked', 400)
    }

    // Check for duplicate registration booking
    const existing = await prisma.slotBooking.findUnique({
      where: { registrationId: parsedRegId }
    })
    if (existing) {
      return errorResponse(res, 'This registration already has a booking', 409)
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.slotBooking.create({
        data: {
          slotId: parsedSlotId,
          registrationId: parsedRegId,
          userId,
          status: 'CONFIRMED'
        }
      })

      await tx.collectionSlot.update({
        where: { id: parsedSlotId },
        data: { currentBookings: { increment: 1 } }
      })

      return booking
    })

    return successResponse(res, { booking: result }, 'Slot booked successfully', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to book slot', 500)
  }
}

// PUT /api/racepack/cancel/:id
export const cancelBooking = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid booking id', 400)

    const booking = await prisma.slotBooking.findUnique({ where: { id } })
    if (!booking) return errorResponse(res, 'Booking not found', 404)

    if (booking.status === 'CANCELLED') {
      return errorResponse(res, 'Booking is already cancelled', 400)
    }

    if (booking.status === 'COLLECTED') {
      return errorResponse(res, 'Cannot cancel a booking that has been collected', 400)
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.slotBooking.update({
        where: { id },
        data: { status: 'CANCELLED' }
      })

      await tx.collectionSlot.update({
        where: { id: booking.slotId },
        data: { currentBookings: { decrement: 1 } }
      })

      return updated
    })

    return successResponse(res, { booking: result }, 'Booking cancelled')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to cancel booking', 500)
  }
}

// POST /api/racepack/checkin
export const checkIn = async (req, res) => {
  try {
    const { bookingId, notes } = req.body

    if (!bookingId) return errorResponse(res, 'bookingId is required', 400)

    const id = parseInt(bookingId)
    if (isNaN(id)) return errorResponse(res, 'Invalid bookingId', 400)

    const booking = await prisma.slotBooking.findUnique({ where: { id } })
    if (!booking) return errorResponse(res, 'Booking not found', 404)

    if (booking.status !== 'CONFIRMED') {
      return errorResponse(res, `Cannot check in a booking with status ${booking.status}`, 400)
    }

    const checkedInBy = req.user.id

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.slotBooking.update({
        where: { id },
        data: {
          status: 'COLLECTED',
          collectedAt: new Date()
        }
      })

      const record = await tx.collectionRecord.create({
        data: {
          bookingId: id,
          checkedInBy,
          notes: notes || null
        }
      })

      return { booking: updated, record }
    })

    return successResponse(res, result, 'Check-in successful')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to check in', 500)
  }
}

// ── Inventory ─────────────────────────────────────────────────────────────────

// GET /api/racepack/inventory?eventId=
export const getInventory = async (req, res) => {
  try {
    const { eventId } = req.query
    const where = eventId ? { eventId: parseInt(eventId) } : {}

    const items = await prisma.racePackItem.findMany({
      where,
      include: { inventory: true },
      orderBy: { createdAt: 'asc' }
    })

    return successResponse(res, { items }, 'Inventory fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch inventory', 500)
  }
}

// PUT /api/racepack/inventory/:itemId
export const updateInventory = async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId)
    if (isNaN(itemId)) return errorResponse(res, 'Invalid itemId', 400)

    const { totalStock, allocated, collected } = req.body

    // Verify item exists
    const item = await prisma.racePackItem.findUnique({ where: { id: itemId } })
    if (!item) return errorResponse(res, 'Race pack item not found', 404)

    const parsedTotal = totalStock !== undefined ? parseInt(totalStock) : undefined
    const parsedAllocated = allocated !== undefined ? parseInt(allocated) : undefined
    const parsedCollected = collected !== undefined ? parseInt(collected) : undefined

    // Build update data with derived remaining
    const buildData = (current) => {
      const newTotal = parsedTotal !== undefined ? parsedTotal : current.totalStock
      const newAllocated = parsedAllocated !== undefined ? parsedAllocated : current.allocated
      const newCollected = parsedCollected !== undefined ? parsedCollected : current.collected
      return {
        totalStock: newTotal,
        allocated: newAllocated,
        collected: newCollected,
        remaining: newTotal - newAllocated
      }
    }

    let inventory
    const existing = await prisma.inventory.findUnique({ where: { itemId } })

    if (existing) {
      inventory = await prisma.inventory.update({
        where: { itemId },
        data: buildData(existing)
      })
    } else {
      const total = parsedTotal ?? 0
      const alloc = parsedAllocated ?? 0
      const coll = parsedCollected ?? 0
      inventory = await prisma.inventory.create({
        data: {
          itemId,
          totalStock: total,
          allocated: alloc,
          collected: coll,
          remaining: total - alloc
        }
      })
    }

    return successResponse(res, { inventory }, 'Inventory updated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update inventory', 500)
  }
}
