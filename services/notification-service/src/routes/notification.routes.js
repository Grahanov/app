import { Router } from 'express'
import { body } from 'express-validator'
import {
  sendEmail,
  sendBulkEmail,
  getTemplates,
  createTemplate,
  updateTemplate,
  getLogs
} from '../controllers/notification.controller.js'

const router = Router()

// POST /api/notification/email
router.post(
  '/email',
  [
    body('to').isEmail().withMessage('Valid recipient email is required'),
    body('subject').notEmpty().withMessage('Subject is required'),
    body('html').notEmpty().withMessage('HTML body is required')
  ],
  sendEmail
)

// POST /api/notification/email/bulk
router.post(
  '/email/bulk',
  [
    body('templateId').notEmpty().withMessage('templateId is required'),
    body('recipients').isArray({ min: 1 }).withMessage('recipients must be a non-empty array'),
    body('recipients.*.to').isEmail().withMessage('Each recipient must have a valid email')
  ],
  sendBulkEmail
)

// GET /api/notification/templates
router.get('/templates', getTemplates)

// POST /api/notification/templates
router.post(
  '/templates',
  [
    body('name').notEmpty().withMessage('Template name is required'),
    body('subject').notEmpty().withMessage('Subject is required'),
    body('body').notEmpty().withMessage('Body is required'),
    body('type').optional().isIn(['EMAIL', 'SMS', 'PUSH']).withMessage('type must be EMAIL, SMS, or PUSH')
  ],
  createTemplate
)

// PUT /api/notification/templates/:id
router.put('/templates/:id', updateTemplate)

// GET /api/notification/logs
router.get('/logs', getLogs)

export default router
