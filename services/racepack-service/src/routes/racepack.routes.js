import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  createSlot,
  getSlots,
  getSlotById,
  bookSlot,
  cancelBooking,
  checkIn,
  getInventory,
  updateInventory
} from '../controllers/racepack.controller.js'

const router = Router()

// ── Collection Slot routes ────────────────────────────────────────────────────
// Admin / organizer only
router.post('/slots', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), createSlot)

// Public slot listing (requires auth to see bookings detail)
router.get('/slots', authenticate, getSlots)
router.get('/slots/:id', authenticate, getSlotById)

// ── Booking routes ────────────────────────────────────────────────────────────
router.post('/book', authenticate, bookSlot)
router.put('/cancel/:id', authenticate, cancelBooking)

// ── Check-in route (staff only) ───────────────────────────────────────────────
router.post('/checkin', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'STAFF'), checkIn)

// ── Inventory routes ──────────────────────────────────────────────────────────
router.get('/inventory', authenticate, getInventory)
router.put('/inventory/:itemId', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), updateInventory)

export default router
