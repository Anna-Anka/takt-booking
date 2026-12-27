import { expect, it } from 'vitest'
import type { Booking } from '../../shared/model'
import { number, request, json, login, setup, mine } from '../support/api'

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
