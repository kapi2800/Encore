import { integer, pgTable, text } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  email: text().unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text({ enum: ['user', 'admin'] }).notNull().default('user'),
})
