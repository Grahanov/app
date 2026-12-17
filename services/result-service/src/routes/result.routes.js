import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  importResults,
  recordResult,
  updateResult,
  deleteResult,
  recalculateRanksAndStats,
  getLeaderboard,
  getResultByBIB,
  generateCertificate,
  uploadPhotos,
  getGallery,
  getStats,
  getMyResults
} from '../controllers/result.controller.js'

const router = Router()

// ── Static-prefix routes must come before wildcard /:eventId routes ───────────

// Import bulk results (admin / timing system)
router.post('/import', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'TIMING'), importResults)

// Record single result manually
router.post('/record', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'TIMING'), recordResult)

// Recalculate ranks and stats
router.post('/recalculate/:eventId', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'TIMING'), recalculateRanksAndStats)

// Generate / return certificate for a result (public e-certificate viewing)
router.get('/certificate/:id', generateCertificate)

// Upload photo gallery entries (POST /photos)
router.post('/photos', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'PHOTOGRAPHER'), uploadPhotos)

// Get gallery for an event (GET /photos/:eventId)
router.get('/photos/:eventId', getGallery)

// Get race statistics for an event (GET /stats/:eventId)
router.get('/stats/:eventId', getStats)

// Update single result by ID
router.put('/:id', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'TIMING'), updateResult)

// Delete single result by ID
router.delete('/:id', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER', 'TIMING'), deleteResult)

// Current participant's results
router.get('/my', authenticate, getMyResults)

// ── Wildcard routes ───────────────────────────────────────────────────────────

// Leaderboard for an event (GET /:eventId)
router.get('/:eventId', getLeaderboard)

// Result by BIB number within an event (GET /:eventId/:bibNo)
router.get('/:eventId/:bibNo', getResultByBIB)

export default router
