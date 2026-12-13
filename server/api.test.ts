import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import request from 'supertest'
import { db } from './db'
import { app } from './app'

const schema = 'test_' + crypto.randomUUID().replaceAll('-', '')
process.env.PGOPTIONS = '-c search_path=' + schema
const api = request(app)
const account = { name: 'Asha', email: 'asha@example.com', password: 'hello1234' }

before(async () => {
  await db.execute('CREATE SCHEMA ' + schema)
  await migrate(db, { migrationsFolder: 'drizzle', migrationsSchema: schema })
  await createAccounts()
})

after(async () => {
  await db.execute('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE')
  await db.$client.end()
})

test('registration creates a regular user and rejects duplicate emails', async () => {
  const { body } = await api.post('/api/auth/register').send({ ...account, role: 'admin' }).expect(201)
  assert.equal(body.user.role, 'user')
  assert.equal(body.user.passwordHash, undefined)
  assert.ok(body.token)
  await api.post('/api/auth/register').send({ ...account, email: 'ASHA@example.com' }).expect(409)
  await api.post('/api/auth/register').send({ ...account, email: 'bad' }).expect(400)
})

test('login checks the password and event routes require a valid token', async () => {
  const guest = { ...account, email: 'guest@example.org' }
  await api.post('/api/auth/login').send({ ...guest, password: 'incorrect' }).expect(401)
  const { body } = await api.post('/api/auth/login').send(guest).expect(200)
  assert.equal(body.user.name, account.name)
  await api.get('/api/events').expect(401)
  await api.get('/api/events').auth('invalid', { type: 'bearer' }).expect(401)
})

const event = {
  code: 'MUSIC', name: 'Summer Sounds', venue: 'Central Park', category: 'Music',
  startsAt: new Date(Date.now() + 86400000).toISOString(), price: 199.95, seats: 5,
}
let admin: string
let user: string

async function createAccounts() {
  const staff = { ...account, email: 'staff@example.org' }
  await api.post('/api/auth/register').send(staff).expect(201)
  await db.execute("UPDATE users SET role = 'admin' WHERE email = 'staff@example.org'")
  admin = 'Bearer ' + (await api.post('/api/auth/login').send(staff)).body.token
  const guest = await api.post('/api/auth/register').send({ ...account, email: 'guest@example.org' })
  user = 'Bearer ' + guest.body.token
}

async function createEvent(code: string, overrides = {}) {
  const result = await api.post('/api/events').set('Authorization', admin)
    .send({ ...event, code, ...overrides }).expect(201)
  return '/api/events/' + result.body.id
}

test('only admins can create, edit, add seats and delete', async () => {
  const path = await createEvent('EDIT')
  await api.post('/api/events').set('Authorization', user).send(event).expect(403)
  await api.put(path).set('Authorization', user).send(event).expect(403)
  await api.post(path + '/add-seats').set('Authorization', user).send({ seats: 2 }).expect(403)
  await api.delete(path).set('Authorization', user).expect(403)
  const edit = await api.put(path).set('Authorization', admin).send({ name: 'Jazz' }).expect(200)
  assert.equal(edit.body.name, 'Jazz')
  await api.post(path + '/add-seats').set('Authorization', admin).send({ seats: -1 }).expect(400)
  const add = await api.post(path + '/add-seats').set('Authorization', admin).send({ seats: 3 }).expect(200)
  assert.equal(add.body.seats, 8)
  await api.delete(path).set('Authorization', admin).expect(204)
  await api.delete(path).set('Authorization', admin).expect(404)
})

test('duplicate codes are rejected on creation and update', async () => {
  const original = await createEvent('MUSIC')
  const path = await createEvent('OTHER', { name: 'Talk' })
  await api.post('/api/events').set('Authorization', admin).send(event).expect(409)
  await api.put(path).set('Authorization', admin).send({ code: 'music' }).expect(409)
  await api.delete(path).set('Authorization', admin).expect(204)
  await api.delete(original).set('Authorization', admin).expect(204)
})

test('list skips past events and search combines name, venue, category, dates and price', async () => {
  await createEvent('MUSIC')
  await createEvent('TALK', { name: 'Talk' })
  await createEvent('PAST', { startsAt: '2000-01-01T00:00:00Z' })
  const list = await api.get('/api/events').set('Authorization', user).expect(200)
  assert.equal(list.body.length, 2)
  const query = { name: 'sounds', venue: 'park', category: 'Music', from: event.startsAt, to: event.startsAt, minPrice: 199, maxPrice: 200 }
  const search = (filters: object) => api.get('/api/events/search').set('Authorization', user).query(filters).expect(200)
  const result = await search(query)
  assert.equal(result.body[0].code, 'MUSIC')
  assert.equal(result.body.length, 1)
  for (const filter of [{ category: 'Sport' }, { venue: 'arena' }, { minPrice: 200 }, { maxPrice: 190 },
    { from: '2100-01-01' }, { to: '2010-01-01' }]) {
    assert.deepEqual((await search(filter)).body, [])
  }
})

function book(path: string, tickets: unknown) {
  return api.post(path + '/book').set('Authorization', user).send({ tickets })
}

async function seats(code: string) {
  const { body } = await api.get('/api/events').set('Authorization', user).expect(200)
  return body.find((item: { code: string }) => item.code === code).seats
}

test('invalid requests leave the seat count unchanged and past events reject bookings', async () => {
  const path = await createEvent('LIMITS')
  for (const tickets of [0, -1, 1.5, '2', null]) await book(path, tickets).expect(400)
  await book(path, 6).expect(409)
  assert.equal(await seats('LIMITS'), 5)
  await api.put(path).set('Authorization', admin).send({ startsAt: '2020-01-01T00:00:00Z' })
  await book(path, 1).expect(409)
})

test('bookings keep the original total and only their owner can cancel once', async () => {
  const path = await createEvent('FEST')
  const { body } = await book(path, 3).expect(201)
  assert.equal(body.total, 599.85)
  assert.equal(body.status, 'confirmed')
  assert.equal(await seats('FEST'), 2)
  await api.put(path).set('Authorization', admin).send({ price: 400 }).expect(200)
  await api.delete(path).set('Authorization', admin).expect(409)
  const mine = await api.get('/api/bookings/me').set('Authorization', user).expect(200)
  assert.equal(mine.body[0].total, 599.85)
  assert.equal(mine.body[0].event.code, 'FEST')
  const others = await api.get('/api/bookings/me').set('Authorization', admin).expect(200)
  assert.deepEqual(others.body, [])
  const cancel = '/api/bookings/' + body.id + '/cancel'
  await api.post(cancel).set('Authorization', admin).expect(403)
  const results = await Promise.all([1, 2].map(() => api.post(cancel).set('Authorization', user)))
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
  assert.equal(await seats('FEST'), 5)
  const history = await api.get('/api/bookings/me').set('Authorization', user)
  assert.equal(history.body[0].status, 'cancelled')
})

test('two simultaneous requests cannot reserve the same seat', async () => {
  const path = await createEvent('LAST', { seats: 1 })
  const second = await api.post('/api/auth/register').send({ ...account, email: 'second@example.org' }).expect(201)
  const other = api.post(path + '/book').auth(second.body.token, { type: 'bearer' }).send({ tickets: 1 })
  const results = await Promise.all([book(path, 1), other])
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409])
  assert.equal(await seats('LAST'), 0)
})

test('missing events and bookings return 404', async () => {
  await book('/api/events/99999', 1).expect(404)
  await api.post('/api/bookings/99999/cancel').set('Authorization', user).expect(404)
  await api.post('/api/events/99999/add-seats').set('Authorization', admin).send({ seats: 1 }).expect(404)
})

test('the last available tickets can be booked exactly once', async () => {
  const path = await createEvent('FULL')
  await book(path, 5).expect(201)
  await book(path, 1).expect(409)
  assert.equal(await seats('FULL'), 0)
})

test('invalid event details are rejected before insertion', async () => {
  for (const invalid of [{ code: ' ' }, { seats: -1 }, { price: 0.001 }, { startsAt: 'bad' }]) {
    await api.post('/api/events').set('Authorization', admin).send({ ...event, code: 'INVALID', ...invalid }).expect(400)
  }
})

test('reversed date and price filters return a validation error', async () => {
  for (const query of [{ minPrice: 5, maxPrice: 0 }, { from: '2030-02-02', to: '2030-02-01' }]) {
    await api.get('/api/events/search').set('Authorization', user).query(query).expect(400)
  }
})

test('a changed price needs confirmation before any seats are deducted', async () => {
  const path = await createEvent('QUOTE', { price: 250 })
  const reserve = (expectedPrice: number) => api.post(path + '/book').set('Authorization', user)
    .send({ tickets: 2, expectedPrice })
  await reserve(200).expect(409)
  assert.equal(await seats('QUOTE'), 5)
  assert.equal((await reserve(250).expect(201)).body.total, 500)
})

test('adding seats counts reservations that may later be cancelled', async () => {
  const path = await createEvent('CAPACITY', { seats: 1000000 })
  await book(path, 1).expect(201)
  await api.post(path + '/add-seats').set('Authorization', admin).send({ seats: 1 }).expect(409)
  assert.equal(await seats('CAPACITY'), 999999)
})

test('a booking cannot be cancelled after the event starts', async () => {
  const path = await createEvent('STARTED')
  const { body } = await book(path, 1).expect(201)
  await api.put(path).set('Authorization', admin).send({ startsAt: '2020-01-01T00:00:00Z' }).expect(200)
  await api.post('/api/bookings/' + body.id + '/cancel').set('Authorization', user).expect(409)
})
