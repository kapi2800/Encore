import express, { type ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { auth, requireUser } from './auth'
import { eventRoutes } from './events'
import { bookingRoutes } from './bookings'

export const app = express()
app.use(express.json())
app.use('/api/auth', auth)
app.use('/api', requireUser)
app.use('/api/events', eventRoutes)
app.use('/api', bookingRoutes)
app.use('/api', (_req, res) => res.status(404).json({ error: 'Route not found' }))
app.use(express.static('dist'))

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    const issue = error.issues[0]
    return res.status(400).json({ error: [issue.path.join('.'), issue.message].filter(Boolean).join(': ') })
  }
  if (error.status === 400) return res.status(400).json({ error: 'Invalid request' })
  if (error.cause?.code === '23505') return res.status(409).json({ error: 'Event code already exists' })
  if (error.cause?.code === '23503') return res.status(409).json({ error: 'This event has a booking history and cannot be deleted' })
  console.error(error.cause?.message ?? error.message)
  res.status(500).json({ error: 'Something went wrong' })
}

app.use(handleError)
