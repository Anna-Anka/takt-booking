import { Hono } from 'hono'
import { z } from 'zod'
import { id, reservation, type Booking } from '@shared/model'
import { db, rows, sql } from '../db'
import { user } from '../account'
import { fail } from '../errors'
import { valid } from '../events'
import { reserve } from './reserve'
import { change } from './change-status'

export const bookingRoutes = new Hono()

bookingRoutes.get('/mine', async (c) => {
  const current = await user(c)

  return c.json(
    await rows<Booking>(
      db,
      sql`
        select a.*, r.name hall, b.name company
        from bookings a
        join rooms r on r.id=a.room
        join businesses b on b.id=r.business
        where a.phone=${current}
        order by a.date desc, a.start desc
      `,
    ),
  )
})

bookingRoutes.post('/book/:business', async (c) => {
  const current = await user(c)
  const data = reservation
    .extend({ move: z.object({ id, version: z.number().int() }).optional() })
    .parse(await c.req.json())

  return c.json(
    await reserve({
      business: id.parse(c.req.param('business')),
      user: current,
      details: data,
      move: data.move,
    }),
    201,
  )
})

bookingRoutes.post('/cancel/:id', async (c) =>
  c.json(
    await change(id.parse(c.req.param('id')), {
      user: await user(c),
      version: z.object({ version: z.number().int().positive() }).parse(await c.req.json()).version,
    }),
  ),
)

bookingRoutes.post('/webhook', async (c) => {
  const body = await c.req.text()

  if (!valid(body, c.req.header('x-signature') ?? '')) {
    fail('Неверная подпись', 403)
  }

  const data = z
    .object({
      business: id,
      eventId: id,
      booking: id,
      version: z.number().int().positive(),
      status: z.enum(['confirmed', 'cancelled']),
    })
    .parse(JSON.parse(body))

  return c.json(await change(data.booking, data))
})
