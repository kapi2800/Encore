import { Router, type RequestHandler, type Response } from 'express'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { db } from './db'
import { users } from './schema'

const secret = process.env.JWT_SECRET!
if (!secret) throw new Error('Set JWT_SECRET in .env')

const credentials = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).refine(value => Buffer.byteLength(value) <= 72, 'Password is too long'),
})

function signIn(res: Response, { id, name, role }: typeof users.$inferSelect) {
  const token = jwt.sign({ id, role }, secret, { expiresIn: '1d' })
  res.json({ token, user: { id, name, role } })
}

export const auth = Router()

auth.post('/register', async (req, res) => {
  const { name, email, password } = credentials.extend({ name: z.string().trim().min(1).max(80) }).parse(req.body)
  const passwordHash = await bcrypt.hash(password, 10)
  const [user] = await db.insert(users).values({ name, email, passwordHash }).onConflictDoNothing().returning()
  if (!user) return res.status(409).json({ error: 'Email already registered' })
  signIn(res.status(201), user)
})

auth.post('/login', async (req, res) => {
  const { email, password } = credentials.parse(req.body)
  const [user] = await db.select().from(users).where(eq(users.email, email))
  if (!user || !await bcrypt.compare(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password' })
  }
  signIn(res, user)
})

export const requireUser: RequestHandler = (req, res, next) => {
  const token = req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1]
  try {
    res.locals.user = jwt.verify(token ?? '', secret)
  } catch {
    return res.status(401).json({ error: 'Please sign in again' })
  }
  next()
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' })
  next()
}
