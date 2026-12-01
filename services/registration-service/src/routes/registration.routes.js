import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  createEvent,
  getEvents,
  getEventBySlug,
  updateEvent
} from '../controllers/event.controller.js'
import {
  createRegistration,
  getMyRegistrations,
  getRegistrationById,
  updateStatus
} from '../controllers/registration.controller.js'

const router = Router()

// ── Event routes ──────────────────────────────────────────────────────────────
// Public
router.get('/events', getEvents)
router.get('/events/:slug', getEventBySlug)

// Admin / organizer only
router.post('/events', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), createEvent)
router.put('/events/:id', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), updateEvent)

// ── Registration routes ───────────────────────────────────────────────────────
router.post('/registrations', authenticate, createRegistration)
router.get('/registrations/me', authenticate, getMyRegistrations)
router.get('/registrations/:id', authenticate, getRegistrationById)
router.patch(
  '/registrations/:id/status',
  authenticate,
  requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'),
  updateStatus
)

export default router
