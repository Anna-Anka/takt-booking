import { once } from 'node:events'
import { serve } from '@hono/node-server'
import { deliver, valid } from '../server/events'
import { randomInt, randomUUID } from 'node:crypto'
import { beforeAll, expect, it } from 'vitest'
import app from '../server/app'
import { db, migrate, rows, sql } from '../server/db'
import { sign } from '../server/events'
import type { Booking, Business, Room } from '../shared/model'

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

function request(path: string, cookie = '', data?: object, signature = '') {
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
  const response = await request('/login', '', { phone, code: '0000' })
  await json(response)
  const cookie = response.headers.get('set-cookie')?.split(';')[0]
  if (!cookie) throw new Error('В ответе нет сессии')
  return cookie
}

async function setup(name = 'Ипанема') {
  const owner = await login()
  const company = await json<Business>(await request('/businesses', owner, { name }), 201)
  const room = await json<Room>(await request('/rooms', owner, { name: 'Зал', days: schedule }))
  const path = '/book/' + company.id
  const calendar = '/calendar/' + company.id + '?date=' + monday
  const slot = { room: room.id, date: monday, start: 18, end: 20, price: 100_000 }

  return { owner, company, room, path, calendar, slot }
}

async function mine(cookie: string) {
  return json<Booking[]>(await request('/mine', cookie))
}

async function outgoing(booking: string) {
  return rows<{ event: string; version: number }>(
    db,
    sql`select payload->>'event' as event, (payload->'booking'->>'version')::int as version
        from outbox where payload->'booking'->>'id' = ${booking} order by version`,
  )
}

it('считает цену по дню и двум ставкам, применяет скидку с двух часов включительно', async () => {
  const { owner, path, slot } = await setup()
  const interval = { ...slot, start: 34, end: 37, price: 175_000 }

  expect((await request(path, owner, { ...interval, price: 1 })).status).toBe(409)
  const short = await json<Booking>(await request(path, owner, interval), 201)
  expect(short.price).toBe(175_000)
  await json(await request('/cancel/' + short.id, owner, { version: 1 }))

  const long = { ...interval, end: 38, price: 200_000 }
  expect(await json<Booking>(await request(path, owner, long), 201)).toMatchObject(long)
  const tuesday = { ...slot, date: '2099-01-06', price: 80_000 }
  expect(await json<Booking>(await request(path, owner, tuesday), 201)).toMatchObject(tuesday)
})

it('отклоняет закрытый день, выход за границы, пустой, обратный и прошедший интервал', async () => {
  const { owner, slot, path } = await setup()

  for (const change of [
    { date: '2099-01-07' },
    { date: '2000-01-03' },
    { start: 17, end: 19 },
    { start: 43, end: 45, price: 150_000 },
    { end: 18 },
    { end: 17 },
  ]) {
    expect((await request(path, owner, { ...slot, ...change })).status).toBe(409)
  }
  expect(await mine(owner)).toEqual([])
})

it('из двух одновременных запросов принимает один, разрешает соседнюю бронь и повторное занятие после отмены', async () => {
  const { owner, slot, path, calendar } = await setup()
  const customer = await login()
  const results = await Promise.all([request(path, owner, slot), request(path, customer, slot)])
  expect(results.map((response) => response.status).sort()).toEqual([201, 409])

  const { bookings } = await json<{ bookings: Booking[] }>(
    await request(calendar + '&admin=1', owner),
  )
  expect(bookings).toHaveLength(1)
  await json(await request(path, customer, { ...slot, start: 20, end: 22 }), 201)
  await json(await request('/cancel/' + bookings[0].id, owner, { version: 1 }))
  await json(await request(path, customer, slot), 201)
})

it('после конфликта сохраняет исходную бронь, после переноса сохраняет историю и отправляет ровно три события', async () => {
  const { owner, path, slot } = await setup()
  const customer = await login()
  const initial = await json<Booking>(await request(path, customer, slot), 201)
  await json(await request(path, owner, { ...slot, start: 20, end: 22 }), 201)

  const move = { id: initial.id, version: 1 }
  const overlap = { ...slot, move, start: 19, end: 21 }
  expect((await request(path, owner, overlap)).status).toBe(409)
  expect(await mine(customer)).toMatchObject([{ ...slot, version: 1, history: [] }])

  const next = { ...slot, start: 36, end: 38, price: 150_000 }
  await json(await request(path, owner, { ...next, move }), 201)
  expect((await request(path, owner, { ...slot, move })).status).toBe(409)
  expect((await request('/cancel/' + initial.id, customer, { version: 1 })).status).toBe(409)
  const [moved] = await mine(customer)
  expect(moved).toMatchObject({ ...next, version: 2 })
  expect(moved.history[0]).toContain('09:00')
  await json(await request('/cancel/' + initial.id, customer, { version: 2 }))
  await json(await request('/cancel/' + initial.id, customer, { version: 2 }))
  expect(await outgoing(initial.id)).toEqual([
    { event: 'created', version: 1 },
    { event: 'updated', version: 2 },
    { event: 'cancelled', version: 3 },
  ])
})

it('защищает чужие данные и показывает клиенту бронь по телефону до регистрации в двух компаниях', async () => {
  const a = await setup('Студия А')
  const b = await setup('Студия Б')
  const phone = number()
  const saved = await json<Booking>(await request(a.path, a.owner, { ...a.slot, phone }), 201)
  const customer = await login('8' + phone.slice(1))
  await json(await request(b.path, customer, b.slot), 201)
  expect((await mine(customer)).map((item) => item.company).sort()).toEqual([
    'Студия А',
    'Студия Б',
  ])

  expect((await request('/mine')).status).toBe(401)
  expect((await request(a.calendar + '&admin=1', b.owner)).status).toBe(403)
  expect((await request('/rooms', b.owner, a.room)).status).toBe(404)
  expect((await request(a.path, customer, b.slot)).status).toBe(404)
  expect((await request(a.path, customer, { ...a.slot, phone: number() })).status).toBe(403)
  expect((await request('/cancel/' + saved.id, b.owner, { version: 1 })).status).toBe(404)
  const calendar = await json<{ bookings: unknown[] }>(await request(a.calendar))
  expect(calendar.bookings).toEqual([{ room: a.room.id, start: 18, end: 20 }])
  await json(await request('/cancel/' + saved.id, customer, { version: 1 }))
  expect((await mine(customer)).find((item) => item.company === 'Студия Б')?.status).toBe('created')
})

it('изменение тарифа сохраняет цену прежней брони, а сдвиг открытия не скрывает её', async () => {
  const { owner, path, slot, room } = await setup()
  await json(await request(path, owner, slot), 201)
  const later = { ...room, days: [{ ...tariff, open: 19 }, ...schedule.slice(1)] }
  expect((await request('/rooms', owner, later)).status).toBe(409)
  const higher = { ...room, days: [{ ...tariff, first: 110_000 }, ...schedule.slice(1)] }
  await json(await request('/rooms', owner, higher))
  const next = { ...slot, start: 20, end: 22 }
  expect((await request(path, owner, next)).status).toBe(409)
  expect(await mine(owner)).toMatchObject([{ price: 100_000 }])
  await json(await request(path, owner, { ...next, price: 110_000 }), 201)
})

it('проверяет подпись и компанию, принимает подтверждение и отмену один раз без исходящего эха', async () => {
  const { owner, path, slot, company } = await setup()
  const booking = await json<Booking>(await request(path, owner, slot), 201)
  const event = {
    booking: booking.id,
    business: company.id,
    version: 1,
    status: 'confirmed',
    eventId: randomUUID(),
  }
  function send(body: typeof event) {
    return request('/webhook', '', body, sign(JSON.stringify(body)))
  }

  expect((await request('/webhook', '', event)).status).toBe(403)
  expect((await send({ ...event, business: randomUUID() })).status).toBe(404)
  await json(await send(event))
  await json(await send(event))
  expect(await mine(owner)).toMatchObject([{ status: 'confirmed', version: 2 }])
  expect((await request(path, owner, slot)).status).toBe(409)

  await json(await send({ ...event, status: 'cancelled', version: 2, eventId: randomUUID() }))
  await json(await send({ ...event, eventId: randomUUID() }))
  expect(await mine(owner)).toMatchObject([{ status: 'cancelled', version: 3 }])
  expect(await outgoing(booking.id)).toEqual([{ event: 'created', version: 1 }])
  await json(await request(path, owner, slot), 201)
})

it('показывает созданную администратором бронь после первого входа и допускает соседнюю', async () => {
  const { owner, path, slot } = await setup()
  const phone = number()
  const booking = await json<Booking>(
    await request(path, owner, { ...slot, phone: '8' + phone.slice(1) }),
    201,
  )
  const client = await login('+' + phone)
  expect(await mine(client)).toMatchObject([{ id: booking.id }])
  await json(await request(path, client, { ...slot, start: 20, end: 22 }), 201)
  expect((await request(path, client, { ...slot, start: 17, end: 18 })).status).toBe(409)
  expect((await request(path, client, { ...slot, date: '2099-01-07' })).status).toBe(409)
})

it('отправляет HTTP повторно после 500, получатель подтверждает один раз и отменяет через webhook', async () => {
  const { owner, path, slot, company } = await setup()
  const booking = await json<Booking>(await request(path, owner, slot), 201)
  const attempts: string[] = []
  const accepted = new Set<string>()
  const api = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' })
  await once(api, 'listening')
  const address = api.address()
  if (!address || typeof address === 'string') throw Error('Нет адреса API')
  const send = async (status: string, version: number) => {
    const body = JSON.stringify({
      business: company.id,
      booking: booking.id,
      eventId: randomUUID(),
      status,
      version,
    })
    const response = await fetch('http://127.0.0.1:' + address.port + '/api/webhook', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-signature': sign(body) },
      body,
    })
    return response.ok
  }
  const mock = serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: async (req) => {
      const body = await req.text()
      if (!valid(body, req.headers.get('x-signature') ?? ''))
        return new Response(null, { status: 403 })
      const event = JSON.parse(body)
      if (event.business !== company.id) return new Response()
      attempts.push(event.eventId)
      if (!accepted.has(event.eventId)) {
        if (!(await send('confirmed', event.booking.version)))
          return new Response(null, { status: 400 })
        accepted.add(event.eventId)
      }
      return new Response(null, { status: attempts.length === 1 ? 500 : 200 })
    },
  })
  await once(mock, 'listening')
  try {
    const endpoint = mock.address()
    if (!endpoint || typeof endpoint === 'string') throw Error('Нет адреса получателя')
    const url = 'http://127.0.0.1:' + endpoint.port
    for (let i = 0; i < 50 && !attempts.length; i++) await deliver(url)
    expect(attempts).toHaveLength(1)
    expect(await mine(owner)).toMatchObject([{ status: 'confirmed', version: 2 }])
    const pending = await rows<{ due: string }>(
      db,
      sql`select due from outbox where id=${attempts[0]} and due>now()`,
    )
    expect(pending).toHaveLength(1)
    await db.execute(sql`update outbox set due=now() where id=${attempts[0]}`)
    await deliver(url)
    expect(attempts).toEqual([attempts[0], attempts[0]])
    expect(accepted.size).toBe(1)
    expect(await send('cancelled', 2)).toBe(true)
    expect(await mine(owner)).toMatchObject([{ status: 'cancelled', version: 3 }])
  } finally {
    mock.close()
    api.close()
  }
})

it('считает три интервала после сохранения сетки и проверяет цену при бронировании', async () => {
  const { owner, room, path, slot, calendar } = await setup()
  const day = {
    open: 18,
    close: 44,
    bands: [
      { end: 24, rate: 80000 },
      { end: 36, rate: 100000 },
      { end: 44, rate: 150000 },
    ],
    threshold: 16,
    discount: 10,
  }
  const save = (bands: typeof day.bands) =>
    request('/rooms', owner, { ...room, days: [{ ...day, bands }, ...schedule.slice(1)] })
  for (const ends of [[], [18, 44], [24, 24, 44], [36, 24, 44], [24, 42], [45]]) {
    expect((await save(ends.map((end) => ({ end, rate: 100000 })))).status).toBe(400)
  }
  await json(await save(day.bands))
  const current = await json<{ rooms: Room[] }>(await request(calendar))
  expect(current.rooms[0].days[0]).toEqual(day)
  const full = { ...slot, start: 23, end: 39, price: 778500 }
  expect((await request(path, owner, { ...full, price: 865000 })).status).toBe(409)
  expect(await json<Booking>(await request(path, owner, full), 201)).toMatchObject(full)
})
