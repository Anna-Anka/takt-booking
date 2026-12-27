import { expect, it } from 'vitest'
import type { Booking } from '@shared/model'
import { request, json, login, setup, mine } from '../support/api'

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
    expect((await request({ path, cookie: owner, data: { ...slot, ...change } })).status).toBe(409)
  }

  expect(await mine(owner)).toEqual([])
})

it('из двух одновременных запросов принимает один, разрешает соседнюю бронь и повторное занятие после отмены', async () => {
  const { owner, slot, path, calendar } = await setup()
  const customer = await login()
  const results = await Promise.all([
    request({ path, cookie: owner, data: slot }),
    request({ path, cookie: customer, data: slot }),
  ])

  expect(results.map((response) => response.status).sort()).toEqual([201, 409])

  const { bookings } = await json<{ bookings: Booking[] }>(
    await request({ path: calendar + '&admin=1', cookie: owner }),
  )

  expect(bookings).toHaveLength(1)
  await json(await request({ path, cookie: customer, data: { ...slot, start: 20, end: 22 } }), 201)
  await json(
    await request({ path: '/cancel/' + bookings[0].id, cookie: owner, data: { version: 1 } }),
  )
  await json(await request({ path, cookie: customer, data: slot }), 201)
})
