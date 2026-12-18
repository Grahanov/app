import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  registerValidation,
  eventValidation,
  handleValidationErrors,
} from '../middleware/validation.middleware.js'

import {
  getEvents,
  getEventBySlug,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  deleteEventCategory,
} from '../controllers/event.controller.js'

import {
  createRegistration,
  getMyRegistrations,
  getAllRegistrations,
  exportRegistrationsCSV,
  getRegistrationById,
  updateRegistrationStatus,
  cancelRegistration,
  checkDuplicate,
  getAdminStats,
} from '../controllers/registration.controller.js'

import {
  initiatePayment,
  paymentCallback,
  getPaymentStatus,
  verifyPromoCode,
} from '../controllers/payment.controller.js'

import { uploadImage } from '../controllers/upload.controller.js'

const router = Router()

// ── Public routes (no auth required) ─────────────────────────────────────────
router.get('/events', getEvents)
router.get('/events/:slug', getEventBySlug)
router.get('/check-duplicate', checkDuplicate)
router.post('/verify-promo', verifyPromoCode)

// ── Protected routes (authenticated participants) ─────────────────────────────
router.post(
  '/register',
  authenticate,
  registerValidation,
  handleValidationErrors,
  createRegistration
)
router.get('/my-registrations', authenticate, getMyRegistrations)
router.get('/my-registrations/:id', authenticate, getRegistrationById)
router.put('/my-registrations/:id/cancel', authenticate, cancelRegistration)

// ── Payment routes ────────────────────────────────────────────────────────────
router.post('/payment/initiate/:registrationId', authenticate, initiatePayment)
router.post('/payment/callback', paymentCallback)
router.get('/payment/status/:registrationId', authenticate, getPaymentStatus)

// ── Admin routes ──────────────────────────────────────────────────────────────
const adminMiddleware = [authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER')]

router.get('/admin/stats', ...adminMiddleware, getAdminStats)
router.get('/admin/registrations', ...adminMiddleware, getAllRegistrations)
router.get('/admin/registrations/:id', ...adminMiddleware, getRegistrationById)
router.put('/admin/registrations/:id/status', ...adminMiddleware, updateRegistrationStatus)

router.post(
  '/admin/events',
  ...adminMiddleware,
  eventValidation,
  handleValidationErrors,
  createEvent
)
router.get('/admin/events/:id', ...adminMiddleware, getEventById)
router.put('/admin/events/:id', ...adminMiddleware, updateEvent)
router.delete('/admin/events/:id', ...adminMiddleware, deleteEvent)
router.delete('/admin/events/:eventId/categories/:categoryId', ...adminMiddleware, deleteEventCategory)

// Admin export (CSV)
router.get('/admin/export', ...adminMiddleware, exportRegistrationsCSV)

// Admin upload image
router.post('/admin/upload', ...adminMiddleware, uploadImage)

// Admin promo codes
router.post('/admin/promo-codes', ...adminMiddleware, async (req, res) => {
  const { default: prisma } = await import('../config/database.js')
  const { successResponse, errorResponse } = await import('../utils/response.js')
  try {
    const { eventId, code, type, value, maxUses, validFrom, validUntil } = req.body
    if (!code || !type || !value || !validFrom || !validUntil) {
      return errorResponse(res, 'Missing required promo code fields', 400)
    }
    const promo = await prisma.promoCode.create({
      data: {
        eventId: eventId ? parseInt(eventId) : null,
        code: code.toUpperCase(),
        type,
        value: parseInt(value),
        maxUses: parseInt(maxUses) || 100,
        validFrom: new Date(validFrom),
        validUntil: new Date(validUntil),
        isActive: true,
      }
    })
    return successResponse(res, { promo }, 'Promo code created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create promo code', 500)
  }
})

export default router
