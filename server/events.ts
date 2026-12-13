import { Router } from 'express'
import { and, eq, gt, gte, ilike, lte, sql, sum } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from './auth'
import { db } from './db'
import { bookings, events } from './schema'
import { maxSeats, maxPrice as priceLimit } from '../limits'

const text = z.string().trim().min(1).max(120)
export const id = z.coerce.number().int().positive().max(2147483647)
export const count = z.number({ error: 'Enter a whole number' }).int('Enter a whole number').positive('Enter at least 1').max(maxSeats)
const event = z.object({
  code: text.toUpperCase(),
  name: text,
  category: text,
  venue: text,
  startsAt: z.iso.datetime({ offset: true }).transform(value => new Date(value)),
  price: z.number().nonnegative().max(priceLimit).multipleOf(0.01),
})
const filters = z.object({
  name: text,
  venue: text,
  category: text,
  from: z.coerce.date(),
  to: z.coerce.date(),
  minPrice: z.coerce.number().nonnegative(),
  maxPrice: z.coerce.number().nonnegative(),
}).partial()
  .refine(f => !f.from || !f.to || f.from <= f.to, 'End date must be on or after the start date')
  .refine(f => (f.minPrice ?? 0) <= (f.maxPrice ?? Infinity), 'Maximum price must be at least the minimum price')

export const eventRoutes = Router()

eventRoutes.get(['/', '/search'], async (req, res) => {
  const { name, venue, category, from, to, minPrice, maxPrice } = filters.parse(req.query)
  const results = await db.select().from(events).where(and(
    gt(events.startsAt, sql`now()`),
    name ? ilike(events.name, `%${name}%`) : undefined,
    venue ? ilike(events.venue, `%${venue}%`) : undefined,
    category ? ilike(events.category, category) : undefined,
    from && gte(events.startsAt, from),
    to && lte(events.startsAt, to),
    minPrice !== undefined ? gte(events.price, minPrice) : undefined,
    maxPrice !== undefined ? lte(events.price, maxPrice) : undefined,
  )).orderBy(events.startsAt, events.id)
  res.json(results)
})

eventRoutes.post('/', requireAdmin, async (req, res) => {
  const data = event.extend({ seats: z.number().int().min(0).max(maxSeats) }).parse(req.body)
  const [created] = await db.insert(events).values(data).returning()
  res.status(201).json(created)
})

eventRoutes.put('/:id', requireAdmin, async (req, res) => {
  const data = event.partial().refine(value => Object.keys(value).length > 0, 'Provide event details').parse(req.body)
  const [updated] = await db.update(events).set(data).where(eq(events.id, id.parse(req.params.id))).returning()
  if (!updated) return res.status(404).json({ error: 'Event not found' })
  res.json(updated)
})

eventRoutes.post('/:id/add-seats', requireAdmin, async (req, res) => {
  const { seats } = z.object({ seats: count }).parse(req.body)
  const eventId = id.parse(req.params.id)
  const updated = await db.transaction(async tx => {
    const [current] = await tx.select().from(events).where(eq(events.id, eventId)).for('update')
    if (!current) return
    const [reserved] = await tx.select({ total: sum(bookings.tickets) }).from(bookings)
      .where(and(eq(bookings.eventId, eventId), eq(bookings.status, 'confirmed')))
    if (current.seats + seats + Number(reserved.total) > maxSeats) return null
    const [row] = await tx.update(events).set({ seats: current.seats + seats })
      .where(eq(events.id, eventId)).returning()
    return row
  })
  if (updated === null) return res.status(409).json({ error: 'Capacity cannot exceed 1,000,000 seats including booked tickets' })
  if (!updated) return res.status(404).json({ error: 'Event not found' })
  res.json(updated)
})

eventRoutes.delete('/:id', requireAdmin, async (req, res) => {
  const [removed] = await db.delete(events).where(eq(events.id, id.parse(req.params.id))).returning()
  if (!removed) return res.status(404).json({ error: 'Event not found' })
  res.sendStatus(204)
})
