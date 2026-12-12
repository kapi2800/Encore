import bcrypt from 'bcryptjs'
import { db } from './db'
import { events, users } from './schema'

const lineup = [
  ['LIVE', 'Neon Nights Festival', 'Music', 'Palace Grounds, Bengaluru', 'festival', 1499, 128],
  ['LAUGH', 'The Comedy Club', 'Comedy', 'The Habitat, Mumbai', 'comedy', 499, 23],
  ['RUN', 'Sunrise 10K', 'Sports', 'Cubbon Park, Bengaluru', 'running', 799, 56],
  ['DEV', 'Design & Tech Summit', 'Conference', 'HITEX, Hyderabad', 'conference', 1299, 90],
  ['BEAT', 'After Hours', 'Music', 'The Piano Man, Delhi', 'dj', 999, 18],
  ['STAGE', 'Behind the Curtain', 'Theatre', 'Prithvi Theatre, Mumbai', 'theatre', 650, 0],
  ['TASTE', 'Street Food Social', 'Food', 'Jawaharlal Nehru Stadium, Delhi', 'food', 349, 45],
  ['HOOPS', 'City Hoops Finals', 'Sports', 'Kanteerava Stadium, Bengaluru', 'basketball', 899, 76],
  ['SUN', 'Golden Hour Live', 'Music', 'Phoenix Marketcity, Pune', 'concert', 1150, 39],
] as const

const passwordHash = await bcrypt.hash('encore123', 10)
await db.transaction(async tx => {
  await tx.insert(users).values([
    { name: 'Aarav Mehta', email: 'user@example.com', passwordHash },
    { name: 'Riya Shah', email: 'admin@example.com', passwordHash, role: 'admin' },
  ]).onConflictDoNothing()
  const rows = lineup.map(([code, name, category, venue, image, price, seats], index) => {
    const startsAt = new Date()
    startsAt.setUTCDate(startsAt.getUTCDate() + 4 + index * 2)
    startsAt.setUTCHours(code === 'RUN' ? 1 : code === 'DEV' ? 4 : 13, 30, 0, 0)
    return { code, name, category, venue, image, price, seats, startsAt }
  })
  await tx.insert(events).values(rows).onConflictDoNothing()
})
await db.$client.end()
