import { expect, it } from 'vitest'
import type { Booking } from '@shared/model'
import { request, json, login, setup, mine, outgoing } from '../support/api'

it('после конфликта сохраняет исходную бронь, после переноса сохраняет историю и отправляет ровно три события', async () => {
  const { owner, path, slot } = await setup()
  const customer = await login()
  const initial = await json<Booking>(await request({ path, cookie: customer, data: slot }), 201)

  await json(await request({ path, cookie: owner, data: { ...slot, start: 20, end: 22 } }), 201)

  const move = { id: initial.id, version: 1 }
  const overlap = { ...slot, move, start: 19, end: 21 }

  expect((await request({ path, cookie: owner, data: overlap })).status).toBe(409)
  expect(await mine(customer)).toMatchObject([{ ...slot, version: 1, history: [] }])

  const next = { ...slot, start: 36, end: 38, price: 150_000 }

  await json(await request({ path, cookie: owner, data: { ...next, move } }), 201)
  expect((await request({ path, cookie: owner, data: { ...slot, move } })).status).toBe(409)
  expect(
    (await request({ path: '/cancel/' + initial.id, cookie: customer, data: { version: 1 } }))
      .status,
  ).toBe(409)
  const [moved] = await mine(customer)

  expect(moved).toMatchObject({ ...next, version: 2 })
  expect(moved.history[0]).toContain('09:00')
  await json(
    await request({ path: '/cancel/' + initial.id, cookie: customer, data: { version: 2 } }),
  )
  await json(
    await request({ path: '/cancel/' + initial.id, cookie: customer, data: { version: 2 } }),
  )
  expect(await outgoing(initial.id)).toEqual([
    { event: 'created', version: 1 },
    { event: 'updated', version: 2 },
    { event: 'cancelled', version: 3 },
  ])
})
