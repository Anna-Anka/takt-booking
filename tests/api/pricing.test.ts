import { expect, it } from 'vitest'
import type { Booking, Room } from '../../shared/model'
import { tariff, schedule, request, json, setup, mine } from '../support/api'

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
