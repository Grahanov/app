import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// ── Summary & Stats ──────────────────────────────────────────────────────────

// GET /api/racepack/summary/:eventId and /api/racepack/stats/:eventId
export const getEventSummary = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const slots = await prisma.collectionSlot.findMany({
      where: { eventId },
      include: {
        bookings: {
          include: { record: true }
        }
      }
    })

    const totalSlots = slots.length
    const totalCapacity = slots.reduce((acc, s) => acc + s.maxCapacity, 0)
    const allBookings = slots.flatMap((s) => s.bookings)
    const totalBookings = allBookings.length
    const totalCollected = allBookings.filter((b) => b.status === 'COLLECTED').length
    const totalConfirmed = allBookings.filter((b) => b.status === 'CONFIRMED').length
    const totalCancelled = allBookings.filter((b) => b.status === 'CANCELLED').length
    const collectionRate = totalBookings > 0 ? Math.round((totalCollected / totalBookings) * 100) : 0

    // Recent collections
    const recentCollections = await prisma.collectionRecord.findMany({
      where: {
        booking: {
          slot: { eventId }
        }
      },
      include: {
        booking: {
          include: { slot: true }
        }
      },
      orderBy: { checkedInAt: 'desc' },
      take: 10
    })

    // Inventory items
    const items = await prisma.racePackItem.findMany({
      where: { eventId },
      include: { inventory: true },
      orderBy: { createdAt: 'asc' }
    })

    return successResponse(
      res,
      {
        summary: {
          totalSlots,
          totalCapacity,
          totalBookings,
          totalCollected,
          totalConfirmed,
          totalCancelled,
          collectionRate
        },
        recentCollections,
        inventory: items
      },
      'Event race pack summary fetched'
    )
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch summary', 500)
  }
}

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

// PUT /api/racepack/slots/:id
export const updateSlot = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid slot id', 400)

    const { date, startTime, endTime, location, maxCapacity, isActive } = req.body

    const existing = await prisma.collectionSlot.findUnique({ where: { id } })
    if (!existing) return errorResponse(res, 'Collection slot not found', 404)

    const data = {}
    if (date) data.date = new Date(date)
    if (startTime) data.startTime = startTime
    if (endTime) data.endTime = endTime
    if (location) data.location = location
    if (maxCapacity !== undefined) data.maxCapacity = parseInt(maxCapacity)
    if (isActive !== undefined) data.isActive = Boolean(isActive)

    const updated = await prisma.collectionSlot.update({
      where: { id },
      data
    })

    return successResponse(res, { slot: updated }, 'Collection slot updated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update collection slot', 500)
  }
}

// DELETE /api/racepack/slots/:id
export const deleteSlot = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid slot id', 400)

    const existing = await prisma.collectionSlot.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true } } }
    })
    if (!existing) return errorResponse(res, 'Collection slot not found', 404)

    if (existing._count.bookings > 0) {
      return errorResponse(res, 'Cannot delete slot that has bookings', 400)
    }

    await prisma.collectionSlot.delete({ where: { id } })
    return successResponse(res, { id }, 'Collection slot deleted')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to delete collection slot', 500)
  }
}

// ── Bookings ──────────────────────────────────────────────────────────────────

// GET /api/racepack/registration/:registrationId
export const getBookingByRegistration = async (req, res) => {
  try {
    const registrationId = parseInt(req.params.registrationId)
    if (isNaN(registrationId)) return errorResponse(res, 'Invalid registrationId', 400)

    const booking = await prisma.slotBooking.findUnique({
      where: { registrationId },
      include: {
        slot: true,
        record: true
      }
    })

    if (!booking) {
      return successResponse(res, { booking: null }, 'No booking found for this registration')
    }

    return successResponse(res, { booking }, 'Booking fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch booking', 500)
  }
}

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
        },
        include: { slot: true }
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
// Body: { bookingId? OR (registrationId, eventId?), notes? }
export const checkIn = async (req, res) => {
  try {
    const { bookingId, registrationId, eventId, notes } = req.body
    const checkedInBy = req.user.id

    let booking
    if (bookingId) {
      const id = parseInt(bookingId)
      if (isNaN(id)) return errorResponse(res, 'Invalid bookingId', 400)
      booking = await prisma.slotBooking.findUnique({
        where: { id },
        include: { slot: true }
      })
    } else if (registrationId) {
      const regId = parseInt(registrationId)
      if (isNaN(regId)) return errorResponse(res, 'Invalid registrationId', 400)
      booking = await prisma.slotBooking.findUnique({
        where: { registrationId: regId },
        include: { slot: true }
      })

      // Walk-in fallback if participant hasn't pre-booked
      if (!booking) {
        const targetEventId = eventId ? parseInt(eventId) : 1
        let slot = await prisma.collectionSlot.findFirst({
          where: { eventId: targetEventId, isActive: true },
          orderBy: { date: 'asc' }
        })
        if (!slot) {
          slot = await prisma.collectionSlot.create({
            data: {
              eventId: targetEventId,
              date: new Date(),
              startTime: '08:00',
              endTime: '18:00',
              location: 'On-Site Collection Desk',
              maxCapacity: 9999,
              currentBookings: 0
            }
          })
        }
        booking = await prisma.slotBooking.create({
          data: {
            slotId: slot.id,
            registrationId: regId,
            userId: req.user.id,
            status: 'CONFIRMED'
          },
          include: { slot: true }
        })
        await prisma.collectionSlot.update({
          where: { id: slot.id },
          data: { currentBookings: { increment: 1 } }
        })
      }
    } else {
      return errorResponse(res, 'bookingId or registrationId is required', 400)
    }

    if (!booking) return errorResponse(res, 'Booking not found', 404)

    if (booking.status === 'COLLECTED') {
      const timeStr = booking.collectedAt ? new Date(booking.collectedAt).toLocaleString('id-ID') : 'earlier date'
      return errorResponse(res, `Race pack already collected on ${timeStr}`, 400)
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.slotBooking.update({
        where: { id: booking.id },
        data: {
          status: 'COLLECTED',
          collectedAt: new Date()
        }
      })

      const record = await tx.collectionRecord.create({
        data: {
          bookingId: booking.id,
          checkedInBy,
          notes: notes || 'Verified and handed over race pack'
        }
      })

      // Update collected count on inventory items for this event
      const targetEventId = booking.slot?.eventId
      if (targetEventId) {
        const items = await tx.racePackItem.findMany({
          where: { eventId: targetEventId },
          include: { inventory: true }
        })
        for (const itm of items) {
          if (itm.inventory) {
            await tx.inventory.update({
              where: { id: itm.inventory.id },
              data: {
                collected: { increment: 1 }
              }
            })
          }
        }
      }

      return { booking: updated, record }
    })

    return successResponse(res, result, 'Check-in successful, race pack delivered')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to check in', 500)
  }
}

// ── Inventory & Items ─────────────────────────────────────────────────────────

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

// POST /api/racepack/items
export const createItem = async (req, res) => {
  try {
    const { eventId, name, description, quantity, unit } = req.body

    if (!eventId || !name || quantity === undefined) {
      return errorResponse(res, 'eventId, name, and quantity are required', 400)
    }

    const qty = parseInt(quantity)
    const item = await prisma.racePackItem.create({
      data: {
        eventId: parseInt(eventId),
        name,
        description: description || null,
        quantity: qty,
        unit: unit || 'pcs',
        inventory: {
          create: {
            totalStock: qty,
            allocated: 0,
            collected: 0,
            remaining: qty
          }
        }
      },
      include: { inventory: true }
    })

    return successResponse(res, { item }, 'Race pack item created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create item', 500)
  }
}

// PUT /api/racepack/inventory/:itemId
export const updateInventory = async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId)
    if (isNaN(itemId)) return errorResponse(res, 'Invalid itemId', 400)

    const { totalStock, allocated, collected } = req.body

    const item = await prisma.racePackItem.findUnique({ where: { id: itemId } })
    if (!item) return errorResponse(res, 'Race pack item not found', 404)

    const parsedTotal = totalStock !== undefined ? parseInt(totalStock) : undefined
    const parsedAllocated = allocated !== undefined ? parseInt(allocated) : undefined
    const parsedCollected = collected !== undefined ? parseInt(collected) : undefined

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

// DELETE /api/racepack/items/:id
export const deleteItem = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid item id', 400)

    const existing = await prisma.racePackItem.findUnique({ where: { id } })
    if (!existing) return errorResponse(res, 'Race pack item not found', 404)

    await prisma.racePackItem.delete({ where: { id } })
    return successResponse(res, { id }, 'Race pack item deleted')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to delete item', 500)
  }
}
