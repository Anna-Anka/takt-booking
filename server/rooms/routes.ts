import { Hono } from 'hono'
import { roomInput, id, dateSchema, type Business, type Booking, type Room } from '@shared/model'
import { db, one, rows, sql } from '../db'
import { admin } from '../account'
import { fail } from '../errors'
import { saveRoom } from './save-room'

export const roomRoutes = new Hono()

roomRoutes.post('/rooms', async (c) => {
  const company = await admin(c)
  const data = roomInput.extend({ id: id.optional() }).parse(await c.req.json())

  return c.json(await saveRoom({ business: company.id, room: data, id: data.id }))
})

roomRoutes.get('/calendar/:id', async (c) => {
  const key = id.parse(c.req.param('id'))
  const date = dateSchema.parse(c.req.query('date'))
  const org = await one<Business>(db, sql`select id,name from businesses where id=${key}`)

  if (!org) {
    fail('Компания не найдена', 404)
  }

  const owner = c.req.query('admin') === '1'

  if (owner && (await admin(c)).id !== key) {
    fail('Нет доступа', 403)
  }

  const rooms = await rows<Room>(
    db,
    sql`select id,name,days from rooms where business=${key} order by name`,
  )

  const fields = owner ? sql`a.*,r.name hall` : sql`a.room,a.start,a."end"`
  const bookings = await rows<Booking>(
    db,
    sql`
      select ${fields}
      from bookings a
      join rooms r on r.id=a.room
      where r.business=${key}
      and a.date=${date}
      and a.status!='cancelled'
      order by a.start
    `,
  )

  return c.json({
    org,
    rooms: rooms.map((room) => ({ id: room.id, ...roomInput.parse(room) })),
    bookings,
  })
})
