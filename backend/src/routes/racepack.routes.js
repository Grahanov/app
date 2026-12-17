import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  getEventSummary,
  createSlot,
  getSlots,
  getSlotById,
  updateSlot,
  deleteSlot,
  bookSlot,
  cancelBooking,
  getBookingByRegistration,
  checkIn,
  getInventory,
  createItem,
  updateInventory,
  deleteItem
} from '../controllers/racepack.controller.js'

const router = Router()

const adminOnly = [authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER')]
const adminStaff = [authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'STAFF', 'VOLUNTEER')]

// ── Summary & Stats ──────────────────────────────────────────────────────────
router.get('/summary/:eventId', ...adminStaff, getEventSummary)
router.get('/stats/:eventId', ...adminStaff, getEventSummary)

// ── Collection Slot routes ────────────────────────────────────────────────────
router.post('/slots', ...adminOnly, createSlot)
router.get('/slots', authenticate, getSlots)
router.get('/slots/:id', authenticate, getSlotById)
router.put('/slots/:id', ...adminOnly, updateSlot)
router.delete('/slots/:id', ...adminOnly, deleteSlot)

// ── Booking routes ────────────────────────────────────────────────────────────
router.post('/book', authenticate, bookSlot)
router.put('/cancel/:id', authenticate, cancelBooking)
router.get('/registration/:registrationId', authenticate, getBookingByRegistration)

// ── Check-in route (Staff / Volunteer / Admin) ────────────────────────────────
router.post('/checkin', ...adminStaff, checkIn)

// ── Inventory & Items routes ──────────────────────────────────────────────────
router.get('/inventory', authenticate, getInventory)
router.post('/items', ...adminOnly, createItem)
router.put('/inventory/:itemId', ...adminStaff, updateInventory)
router.delete('/items/:id', ...adminOnly, deleteItem)

export default router
