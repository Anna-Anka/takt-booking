import { expect, it } from 'vitest'
import type { Booking } from '@shared/model'
import { number, request, json, login, setup, mine } from '../support/api'

it('защищает чужие данные и показывает клиенту бронь по телефону до регистрации в двух компаниях', async () => {
  const a = await setup('Студия А')
  const b = await setup('Студия Б')
  const phone = number()
  const saved = await json<Booking>(
    await request({ path: a.path, cookie: a.owner, data: { ...a.slot, phone } }),
    201,
  )

  const customer = await login('8' + phone.slice(1))

  await json(await request({ path: b.path, cookie: customer, data: b.slot }), 201)
  expect((await mine(customer)).map((item) => item.company).sort()).toEqual([
    'Студия А',
    'Студия Б',
  ])

  expect((await request({ path: '/mine' })).status).toBe(401)
  expect((await request({ path: a.calendar + '&admin=1', cookie: b.owner })).status).toBe(403)
  expect((await request({ path: '/rooms', cookie: b.owner, data: a.room })).status).toBe(404)
  expect((await request({ path: a.path, cookie: customer, data: b.slot })).status).toBe(404)
  expect(
    (await request({ path: a.path, cookie: customer, data: { ...a.slot, phone: number() } }))
      .status,
  ).toBe(403)
  expect(
    (await request({ path: '/cancel/' + saved.id, cookie: b.owner, data: { version: 1 } })).status,
  ).toBe(404)
  const calendar = await json<{ bookings: unknown[] }>(await request({ path: a.calendar }))

  expect(calendar.bookings).toEqual([{ room: a.room.id, start: 18, end: 20 }])
  await json(await request({ path: '/cancel/' + saved.id, cookie: customer, data: { version: 1 } }))
  expect((await mine(customer)).find((item) => item.company === 'Студия Б')?.status).toBe('created')
})

it('показывает созданную администратором бронь после первого входа и допускает соседнюю', async () => {
  const { owner, path, slot } = await setup()
  const phone = number()
  const booking = await json<Booking>(
    await request({ path, cookie: owner, data: { ...slot, phone: '8' + phone.slice(1) } }),
    201,
  )

  const client = await login('+' + phone)

  expect(await mine(client)).toMatchObject([{ id: booking.id }])
  await json(await request({ path, cookie: client, data: { ...slot, start: 20, end: 22 } }), 201)
  expect(
    (await request({ path, cookie: client, data: { ...slot, start: 17, end: 18 } })).status,
  ).toBe(409)
  expect(
    (await request({ path, cookie: client, data: { ...slot, date: '2099-01-07' } })).status,
  ).toBe(409)
})

it('владелец бронирует свой зал по тарифу и освобождает его при отмене', async () => {
  const { owner, path, slot } = await setup()
  const { phone } = await json<{ phone: string }>(await request({ path: '/me', cookie: owner }))
  const client = await login()

  const booking = await json<Booking>(
    await request({ path, cookie: owner, data: { ...slot, phone } }),
    201,
  )

  expect(await mine(owner)).toMatchObject([{ id: booking.id, price: slot.price }])
  expect((await request({ path, cookie: client, data: slot })).status).toBe(409)

  await json(await request({ path: '/cancel/' + booking.id, cookie: owner, data: { version: 1 } }))
  await json(await request({ path, cookie: client, data: slot }), 201)
})
