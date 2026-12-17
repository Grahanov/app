import { Router } from 'express'
import {
  createRoute,
  getRoutes,
  getRouteById,
  updateRoute,
  deleteRoute,
  addCheckpoint,
  uploadPhoto
} from '../controllers/survey.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'

const router = Router()

router.get('/routes', getRoutes)
router.post('/routes', authenticate, createRoute)
router.get('/routes/:id', getRouteById)
router.put('/routes/:id', authenticate, updateRoute)
router.delete('/routes/:id', authenticate, deleteRoute)
router.post('/routes/:id/checkpoints', authenticate, addCheckpoint)
router.post('/routes/:id/photos', authenticate, uploadPhoto)

export default router
