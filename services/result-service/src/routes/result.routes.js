import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  importResults,
  getLeaderboard,
  getResultByBIB,
  generateCertificate,
  uploadPhotos,
  getGallery,
  getStats
} from '../controllers/result.controller.js'

const router = Router()

// ── Static-prefix routes must come before wildcard /:eventId routes ───────────

// Import bulk results (admin / timing system)
router.post('/import', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'TIMING'), importResults)

// Generate / return certificate for a result  (GET /certificate/:id)
router.get('/certificate/:id', authenticate, generateCertificate)

// Upload photo gallery entries  (POST /photos)
router.post('/photos', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'PHOTOGRAPHER'), uploadPhotos)

// Get gallery for an event  (GET /photos/:eventId)
router.get('/photos/:eventId', getGallery)

// Get race statistics for an event  (GET /stats/:eventId)
router.get('/stats/:eventId', getStats)

// ── Wildcard routes ───────────────────────────────────────────────────────────

// Leaderboard for an event  (GET /:eventId)
router.get('/:eventId', getLeaderboard)

// Result by BIB number within an event  (GET /:eventId/:bibNo)
router.get('/:eventId/:bibNo', getResultByBIB)

export default router
