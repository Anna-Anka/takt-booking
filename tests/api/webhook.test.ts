import { expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { sign } from '@server/events'
import type { Booking } from '@shared/model'
import { request, json, setup, mine, outgoing } from '../support/api'

it('проверяет подпись и компанию, принимает подтверждение и отмену один раз без исходящего эха', async () => {
  const { owner, path, slot, company } = await setup()
  const booking = await json<Booking>(await request({ path, cookie: owner, data: slot }), 201)
  const event = {
    booking: booking.id,
    business: company.id,
    version: 1,
    status: 'confirmed',
    eventId: randomUUID(),
  }

  function send(body: typeof event) {
    return request({
      path: '/webhook',
      cookie: '',
      data: body,
      signature: sign(JSON.stringify(body)),
    })
  }

  expect((await request({ path: '/webhook', cookie: '', data: event })).status).toBe(403)
  expect((await send({ ...event, business: randomUUID() })).status).toBe(404)
  await json(await send(event))
  await json(await send(event))
  expect(await mine(owner)).toMatchObject([{ status: 'confirmed', version: 2 }])
  expect((await request({ path, cookie: owner, data: slot })).status).toBe(409)

  await json(await send({ ...event, status: 'cancelled', version: 2, eventId: randomUUID() }))
  await json(await send({ ...event, eventId: randomUUID() }))
  expect(await mine(owner)).toMatchObject([{ status: 'cancelled', version: 3 }])
  expect(await outgoing(booking.id)).toEqual([{ event: 'created', version: 1 }])
  await json(await request({ path, cookie: owner, data: slot }), 201)
})
