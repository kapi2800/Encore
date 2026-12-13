import { Router } from 'express'
import { desc, eq, getTableColumns, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from './db'
import { count, id } from './events'
import { bookings, events } from './schema'

export const bookingRoutes = Router()

bookingRoutes.post('/events/:id/book', async (req, res) => {
  const eventId = id.parse(req.params.id)
  const { tickets, expectedPrice } = z.object({ tickets: count, expectedPrice: z.number().optional() }).parse(req.body)
  const result = await db.transaction(async tx => {
    const [event] = await tx.select().from(events).where(eq(events.id, eventId)).for('update')
    if (!event) return { status: 404, error: 'Event not found' }
    if (event.startsAt.getTime() <= Date.now()) return { status: 409, error: 'Event has started' }
    if (expectedPrice !== undefined && expectedPrice !== event.price) {
      return { status: 409, error: 'Price changed. Review the new total before booking.' }
    }
    if (tickets > event.seats) return { status: 409, error: 'Not enough seats available' }

    await tx.update(events).set({ seats: event.seats - tickets }).where(eq(events.id, eventId))
    const [booking] = await tx.insert(bookings).values({
      userId: res.locals.user.id,
      eventId,
      tickets,
      total: Math.round(event.price * 100) * tickets / 100,
    }).returning()
    return { status: 201, booking }
  })
  res.status(result.status).json(result.booking ?? { error: result.error })
})

bookingRoutes.get('/bookings/me', async (_req, res) => {
  const history = await db.select({ ...getTableColumns(bookings), event: events })
    .from(bookings).innerJoin(events, eq(events.id, bookings.eventId))
    .where(eq(bookings.userId, res.locals.user.id)).orderBy(desc(bookings.bookedAt))
  res.json(history)
})

bookingRoutes.post('/bookings/:id/cancel', async (req, res) => {
  const bookingId = id.parse(req.params.id)
  const result = await db.transaction(async tx => {
    const [row] = await tx.select({ booking: bookings, startsAt: events.startsAt })
      .from(bookings).innerJoin(events, eq(events.id, bookings.eventId))
      .where(eq(bookings.id, bookingId)).for('update')
    if (!row) return { status: 404, error: 'Booking not found' }
    const { booking, startsAt } = row
    if (booking.userId !== res.locals.user.id) return { status: 403, error: 'Only the owner can cancel' }
    if (booking.status === 'cancelled') return { status: 409, error: 'Already cancelled' }
    if (startsAt.getTime() <= Date.now()) return { status: 409, error: 'Event has started' }

    await tx.update(events).set({ seats: sql`${events.seats} + ${booking.tickets}` })
      .where(eq(events.id, booking.eventId))
    const [updated] = await tx.update(bookings).set({ status: 'cancelled' })
      .where(eq(bookings.id, bookingId)).returning()
    return { status: 200, booking: updated }
  })
  res.status(result.status).json(result.booking ?? { error: result.error })
})
