import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../dist/app.js'
import { config } from '../dist/config/environment.js'
import { Store } from '../dist/config/database.js'

async function setup(t) {
  const app = await createApp(config.parse({ DB_PATH: ':memory:', LOG_LEVEL: 'silent' }))
  await app.init()
  t.after(() => app.close())
  return { api: request(app.getHttpServer()), db: app.get(Store) }
}
const alice = { email: 'alice@example.com', password: 'test-only-password' }
async function account(api, user = alice) {
  await api.post('/auth/register').send(user).expect(201, { email: user.email })
  const { body } = await api.post('/auth/login').send(user).expect(200)
  return 'Bearer ' + body.accessToken
}
test('reject invalid configuration', () => {
  for (const input of [
    { PORT: 0 },
    { PORT: 'abc' },
    { CORS_ORIGIN: '*' },
    { CORS_ORIGIN: 'https://example.com/path' },
  ])
    assert.throws(() => config.parse(input))
  assert.equal(config.parse({ CORS_ORIGIN: 'https://example.com' }).PORT, 3000)
})
test('health, docs, validation and throttling', async (t) => {
  const { api } = await setup(t)
  await api.get('/health').expect(200, { status: 'ok' }).expect('X-Content-Type-Options', 'nosniff')
  await api.get('/docs').expect(200)
  const { body } = await api.get('/openapi.json').expect(200)
  assert.ok(body.paths['/notes'].post.requestBody)
  for (let i = 0; i < 10; i++)
    await api.post('/auth/register').send({ email: 'bad', password: 'short' }).expect(400)
  await api.post('/auth/register').send(alice).expect(429)
})
test('sessions reject bad credentials, expired and revoked tokens', async (t) => {
  const { api, db } = await setup(t)
  await api.get('/notes').expect(401)
  await api.post('/auth/login').send(alice).expect(401)
  const auth = await account(api)
  await api
    .post('/auth/register')
    .send({ ...alice, email: alice.email.toUpperCase() })
    .expect(409)
  await api
    .post('/auth/login')
    .send({ ...alice, password: 'incorrect-password' })
    .expect(401)
  await api.post('/auth/logout').set('Authorization', auth).expect(204)
  await api.get('/notes').set('Authorization', auth).expect(401)
  const login = await api.post('/auth/login').send(alice).expect(200)
  db.exec('UPDATE sessions SET expires=0')
  await api
    .get('/notes')
    .set('Authorization', 'Bearer ' + login.body.accessToken)
    .expect(401)
})
test('note CRUD is private to each account', async (t) => {
  const { api } = await setup(t)
  const a = { Authorization: await account(api) }
  const b = { Authorization: await account(api, { ...alice, email: 'bob@example.com' }) }
  const note = { title: 'My note', content: 'private' }
  for (const input of [
    { ...note, title: ' ' },
    { ...note, owner: 2 },
    { title: 'missing content' },
  ])
    await api.post('/notes').set(a).send(input).expect(400)
  const { body } = await api.post('/notes').set(a).send(note).expect(201)
  const path = '/notes/' + body.id
  await api.get('/notes').set(b).expect(200, [])
  await api.get(path).set(b).expect(404)
  await api.patch(path).set(b).send({ title: 'changed' }).expect(404)
  await api.delete(path).set(b).expect(404)
  await api.get('/notes?limit=101').set(a).expect(400)
  await api.get('/notes?limit=1&offset=0').set(a).expect(200, [body])
  await api
    .get(path)
    .set(a)
    .expect(200, { ...note, id: body.id })
  await api.patch(path).set(a).send({}).expect(400)
  await api
    .patch(path)
    .set(a)
    .send({ title: 'edited' })
    .expect(200, { ...body, title: 'edited' })
  await api.patch(path).set(a).send({ content: '' }).expect(200)
  await api.delete(path).set(a).expect(204)
  await api.get(path).set(a).expect(404)
})

test('unexpected database errors do not disclose internals', async (t) => {
  const { api, db } = await setup(t)
  db.exec('DROP TABLE notes')
  await api.get('/health').expect(500, { message: 'Internal server error' })
})
