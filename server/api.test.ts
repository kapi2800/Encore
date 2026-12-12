import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import request from 'supertest'
import { db } from './db'
import { app } from './app'

const schema = 'test_' + process.pid
process.env.PGOPTIONS = '-c search_path=' + schema
const api = request(app)
const account = { name: 'Asha', email: 'asha@example.com', password: 'hello1234' }

before(async () => {
  await db.execute('CREATE SCHEMA ' + schema)
  await migrate(db, { migrationsFolder: 'drizzle', migrationsSchema: schema })
})

after(async () => {
  await db.execute('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE')
  await db.$client.end()
})

test('registration creates a regular user and rejects duplicate emails', async () => {
  const { body } = await api.post('/api/auth/register').send({ ...account, role: 'admin' }).expect(201)
  assert.equal(body.user.role, 'user')
  assert.equal(body.user.password, undefined)
  assert.ok(body.token)
  await api.post('/api/auth/register').send({ ...account, email: 'ASHA@example.com' }).expect(409)
  await api.post('/api/auth/register').send({ ...account, email: 'bad' }).expect(400)
})

test('login checks the password and event routes require a valid token', async () => {
  await api.post('/api/auth/login').send({ ...account, password: 'incorrect' }).expect(401)
  const { body } = await api.post('/api/auth/login').send(account).expect(200)
  assert.equal(body.user.name, account.name)
  await api.get('/api/events').expect(401)
  await api.get('/api/events').auth('invalid', { type: 'bearer' }).expect(401)
})
