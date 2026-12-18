import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import path from 'path'
import { errorMiddleware } from './middleware/error.middleware.js'

import authRoutes from './routes/auth.routes.js'
import surveyRoutes from './routes/survey.routes.js'
import registrationRoutes from './routes/registration.routes.js'
import bibRoutes from './routes/bib.routes.js'
import racepackRoutes from './routes/racepack.routes.js'
import resultRoutes from './routes/result.routes.js'
import notificationRoutes from './routes/notification.routes.js'

const app = express()

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false,
  })
)

app.use(cors())
app.use(morgan('dev'))
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'rems-unified-backend',
    timestamp: new Date().toISOString()
  })
})

// Unified API routes
app.use('/api/auth', authRoutes)
app.use('/api/survey', surveyRoutes)
app.use('/api/bib', bibRoutes)
app.use('/api/racepack', racepackRoutes)
app.use('/api/result', resultRoutes)
app.use('/api/notification', notificationRoutes)

// Registration & Event routes (supports both /api/registration/* and direct /api/events, etc.)
app.use('/api/registration', registrationRoutes)
app.use('/api', registrationRoutes)

// Global Error Handler
app.use(errorMiddleware)

export default app
