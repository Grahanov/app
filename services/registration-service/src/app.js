import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { errorMiddleware } from './middleware/error.middleware.js'
import routes from './routes/registration.routes.js'

const app = express()

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'", 'http:', 'https:', 'data:', 'blob:'],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          'https://app.sandbox.midtrans.com',
          'https://app.midtrans.com'
        ],
        scriptSrcElem: [
          "'self'",
          "'unsafe-inline'",
          'https://app.sandbox.midtrans.com',
          'https://app.midtrans.com'
        ],
        frameSrc: [
          "'self'",
          'https://app.sandbox.midtrans.com',
          'https://app.midtrans.com'
        ],
        connectSrc: [
          "'self'",
          'http:',
          'https:',
          'ws:',
          'wss:',
          'https://app.sandbox.midtrans.com',
          'https://app.midtrans.com'
        ],
        imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https:', 'fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https:', 'fonts.gstatic.com']
      }
    },
    crossOriginEmbedderPolicy: false
  })
)
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'registration-service' }))
app.use('/api', routes)
app.use(errorMiddleware)

export default app
