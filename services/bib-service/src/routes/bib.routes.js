import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  generateBIBs,
  getBIBByRegistration,
  updatePrintStatus,
  getPrintJobs,
  createPrintJob,
  getTemplates
} from '../controllers/bib.controller.js'

const router = Router()

// Generate BIB numbers for an event (admin only)
router.post('/generate/:eventId', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), generateBIBs)

// Get BIB assignment by registration ID
router.get('/:registrationId', authenticate, getBIBByRegistration)

// Update print status of a BIB assignment (admin only)
router.put('/:id/status', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), updatePrintStatus)

// Print job routes
router.get('/jobs', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), getPrintJobs)
router.post('/jobs', authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER'), createPrintJob)

// BIB template routes
router.get('/templates', authenticate, getTemplates)

export default router
