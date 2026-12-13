import bcrypt from 'bcryptjs'
import { isNotNull } from 'drizzle-orm'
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

await db.transaction(async tx => {
  if (process.env.NODE_ENV !== 'production') {
    const passwordHash = await bcrypt.hash('encore123', 10)
    await tx.insert(users).values([
      { name: 'Aarav Mehta', email: 'user@example.com', passwordHash },
      { name: 'Riya Shah', email: 'admin@example.com', passwordHash, role: 'admin' },
    ]).onConflictDoNothing()
  }
  const previous = await tx.select({ image: events.image, startsAt: events.startsAt })
    .from(events).where(isNotNull(events.image))
  const rows = lineup.flatMap(([code, name, category, venue, image, price, seats], index) => {
    const shows = previous.filter(show => show.image === image)
    if (shows.some(show => show.startsAt > new Date())) return []
    const startsAt = new Date()
    startsAt.setUTCDate(startsAt.getUTCDate() + 4 + index * 2)
    startsAt.setUTCHours(code === 'RUN' ? 1 : code === 'DEV' ? 4 : 13, 30, 0, 0)
    const eventCode = shows.length ? code + '-' + startsAt.toISOString().slice(0, 10) : code
    return [{ code: eventCode, name, category, venue, image, price, seats, startsAt }]
  })
  if (rows.length) await tx.insert(events).values(rows).onConflictDoNothing()
})
await db.$client.end()
