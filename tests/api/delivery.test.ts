import { expect, it } from 'vitest'
import { once } from 'node:events'
import { serve } from '@hono/node-server'
import { randomUUID } from 'node:crypto'
import { deliver, valid, sign } from '@server/events'
import { db, rows, sql } from '@server/db'
import type { Booking } from '@shared/model'
import { request, json, setup, mine } from '../support/api'
import { app } from '@server/app'

it('отправляет HTTP повторно после 500, получатель подтверждает один раз и отменяет через webhook', async () => {
  const { owner, path, slot, company } = await setup()
  const booking = await json<Booking>(await request({ path, cookie: owner, data: slot }), 201)
  const attempts: string[] = []
  const accepted = new Set<string>()
  const api = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' })

  await once(api, 'listening')
  const address = api.address()

  if (!address || typeof address === 'string') {
    throw Error('Нет адреса API')
  }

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

      if (!valid(body, req.headers.get('x-signature') ?? '')) {
        return new Response(null, { status: 403 })
      }

      const event = JSON.parse(body)

      if (event.business !== company.id) {
        return new Response()
      }

      attempts.push(event.eventId)

      if (!accepted.has(event.eventId)) {
        if (!(await send('confirmed', event.booking.version))) {
          return new Response(null, { status: 400 })
        }

        accepted.add(event.eventId)
      }

      return new Response(null, { status: attempts.length === 1 ? 500 : 200 })
    },
  })

  await once(mock, 'listening')

  try {
    const endpoint = mock.address()

    if (!endpoint || typeof endpoint === 'string') {
      throw Error('Нет адреса получателя')
    }

    const url = 'http://127.0.0.1:' + endpoint.port

    for (let i = 0; i < 50 && !attempts.length; i++) {
      await deliver(url)
    }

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
