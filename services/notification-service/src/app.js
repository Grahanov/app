import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { errorMiddleware } from './middleware/error.middleware.js'
import routes from './routes/notification.routes.js'

const app = express()

app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-service' }))
app.use('/api/notification', routes)
app.use(errorMiddleware)

export default app
