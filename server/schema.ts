import { check, integer, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const users = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  email: text().unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text({ enum: ['user', 'admin'] }).notNull().default('user'),
})

export const events = pgTable('events', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  code: text().unique().notNull(),
  name: text().notNull(),
  venue: text().notNull(),
  category: text().notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  price: numeric({ precision: 10, scale: 2, mode: 'number' }).notNull(),
  seats: integer().notNull(),
  image: text(),
}, table => [check('available_seats', sql`${table.seats} >= 0`)])
