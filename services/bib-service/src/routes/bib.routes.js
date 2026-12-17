import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.middleware.js'
import {
  getBIBStats,
  getBIBNumbers,
  generateBIBs,
  assignBIB,
  getBIBByRegistration,
  updatePrintStatus,
  getPrintJobs,
  createPrintJob,
  completePrintJob,
  getTemplates
} from '../controllers/bib.controller.js'

const router = Router()

const adminOnly = [authenticate, requireRole('SUPER_ADMIN', 'EVENT_ORGANIZER')]

// Stats
router.get('/stats/:eventId', ...adminOnly, getBIBStats)

// BIB Number list
router.get('/numbers/:eventId', ...adminOnly, getBIBNumbers)

// Generate BIB numbers for an event
router.post('/generate/:eventId', ...adminOnly, generateBIBs)

// Assign BIB to a registration
router.post('/assign', ...adminOnly, assignBIB)

// Print job routes (must be before parametric routes)
router.get('/jobs', ...adminOnly, getPrintJobs)
router.post('/jobs', ...adminOnly, createPrintJob)
router.put('/jobs/:id/complete', ...adminOnly, completePrintJob)

// BIB template routes (must be before parametric routes)
router.get('/templates', authenticate, getTemplates)

// Get BIB assignment by registration ID (support both /registration/:registrationId and /:registrationId)
router.get('/registration/:registrationId', authenticate, getBIBByRegistration)
router.get('/:registrationId', authenticate, getBIBByRegistration)

// Update print status of a single BIB assignment
router.put('/:id/status', ...adminOnly, updatePrintStatus)

export default router
