import { randomInt } from 'node:crypto'
import { beforeAll, expect } from 'vitest'
import { app } from '@server/app'
import { db, migrate, rows, sql } from '@server/db'
import type { Booking, Business, Room } from '@shared/model'

beforeAll(async () => {
  await migrate()
})

const monday = '2099-01-05'
const tariff = {
  open: 18,
  split: 36,
  close: 44,
  first: 100_000,
  second: 150_000,
  threshold: 4,
  discount: 20,
}

const schedule = [tariff, { ...tariff, first: 80_000 }, null, null, null, null, null]

function number() {
  return '79' + randomInt(1_000_000_000).toString().padStart(9, '0')
}

type ApiRequest = {
  path: string
  cookie?: string
  data?: object
  signature?: string
}

function request({ path, cookie = '', data, signature = '' }: ApiRequest) {
  return app.request('/api' + path, {
    method: data ? 'POST' : 'GET',
    headers: { cookie, 'content-type': 'application/json', 'x-signature': signature },
    body: JSON.stringify(data),
  })
}

async function json<T>(response: Response, status = 200): Promise<T> {
  const result = await response.json()

  expect(response.status, JSON.stringify(result)).toBe(status)

  return result
}

async function login(phone = number()) {
  const response = await request({ path: '/login', cookie: '', data: { phone, code: '0000' } })

  await json(response)
  const cookie = response.headers.get('set-cookie')?.split(';')[0]

  if (!cookie) {
    throw new Error('В ответе нет сессии')
  }

  return cookie
}

async function setup(name = 'Ипанема') {
  const owner = await login()
  const company = await json<Business>(
    await request({ path: '/businesses', cookie: owner, data: { name } }),
    201,
  )

  const room = await json<Room>(
    await request({ path: '/rooms', cookie: owner, data: { name: 'Зал', days: schedule } }),
  )

  const path = '/book/' + company.id
  const calendar = '/calendar/' + company.id + '?date=' + monday
  const slot = { room: room.id, date: monday, start: 18, end: 20, price: 100_000 }

  return { owner, company, room, path, calendar, slot }
}

async function mine(cookie: string) {
  return json<Booking[]>(await request({ path: '/mine', cookie }))
}

async function outgoing(booking: string) {
  return rows<{ event: string; version: number }>(
    db,
    sql`select payload->>'event' as event, (payload->'booking'->>'version')::int as version
        from outbox where payload->'booking'->>'id' = ${booking} order by version`,
  )
}

export { monday, tariff, schedule, number, request, json, login, setup, mine, outgoing }
