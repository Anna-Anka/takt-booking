import { Hono, type Context } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import {
  id,
  title,
  phone,
  roomInput,
  reservation,
  dateSchema,
  type Business,
  type Booking,
  type Room,
} from '../shared/model'
import { db, one, rows, sql } from './db'
import { change, fail, reserve, saveRoom } from './service'
import { valid } from './events'

const app = new Hono().basePath('/api')
async function session(c: Context) {
  const token = getCookie(c, 'session')
  if (!token) return
  return (
    await one<{ phone: string }>(
      db,
      sql`select phone from sessions where token=${token} and expires>now()`,
    )
  )?.phone
}
async function user(c: Context) {
  return (await session(c)) ?? fail('Войдите снова', 401)
}
async function business(owner: string) {
  return one<Business>(db, sql`select id,name from businesses where owner=${owner}`)
}
async function admin(c: Context) {
  return (await business(await user(c))) ?? fail('Нет доступа', 403)
}
app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ message: error.message }, error.status)
  if (error instanceof z.ZodError || error instanceof SyntaxError)
    return c.json({ message: 'Проверьте данные, номер телефона и расписание' }, 400)
  const code = (error.cause as { code?: string })?.code
  if (code === '23P01') return c.json({ message: 'Это время уже занято. Выберите другое.' }, 409)
  if (code === '23505')
    return c.json({ message: 'Такое название или компания уже существует' }, 409)
  console.error(error)
  return c.json({ message: 'Ошибка сервера' }, 500)
})
app.use('*', async (c, next) => {
  if (c.req.method !== 'GET' && !c.req.header('content-type')?.startsWith('application/json'))
    fail('Ожидается JSON', 400)
  c.header('Cache-Control', 'no-store')
  await next()
})
app.post('/login', async (c) => {
  const data = z.object({ phone, code: z.literal('0000') }).parse(await c.req.json())
  const token = crypto.randomUUID()
  await db.execute(sql`insert into sessions(token,phone) values(${token},${data.phone})`)
  setCookie(c, 'session', token, { httpOnly: true, sameSite: 'Lax', path: '/', maxAge: 86400 })
  return c.json({ ok: true })
})
app.post('/logout', async (c) => {
  await db.execute(sql`delete from sessions where token=${getCookie(c, 'session') ?? ''}`)
  deleteCookie(c, 'session', { path: '/' })
  return c.json({ ok: true })
})
app.get('/me', async (c) => {
  const current = await session(c)
  return c.json(current ? { phone: current, business: await business(current) } : {})
})
app.post('/businesses', async (c) => {
  const { name } = z.object({ name: title }).parse(await c.req.json())
  const owner = await user(c)
  return c.json(
    await one(
      db,
      sql`insert into businesses(name,owner) values(${name},${owner}) returning id,name`,
    ),
    201,
  )
})
app.post('/rooms', async (c) => {
  const company = await admin(c)
  const data = roomInput.extend({ id: id.optional() }).parse(await c.req.json())
  return c.json(await saveRoom(company.id, roomInput.parse(data), id.optional().parse(data.id)))
})
app.get('/calendar/:id', async (c) => {
  const key = id.parse(c.req.param('id'))
  const date = dateSchema.parse(c.req.query('date'))
  const org = await one<Business>(db, sql`select id,name from businesses where id=${key}`)
  if (!org) fail('Компания не найдена', 404)
  const owner = c.req.query('admin') === '1'
  if (owner && (await admin(c)).id !== key) fail('Нет доступа', 403)
  const rooms = await rows<Room>(
    db,
    sql`select id,name,days from rooms where business=${key} order by name`,
  )
  const fields = owner ? sql`a.*,r.name hall` : sql`a.room,a.start,a."end"`
  const bookings = await rows<Booking>(
    db,
    sql`select ${fields} from bookings a join rooms r on r.id=a.room where r.business=${key} and a.date=${date} and a.status!='cancelled' order by a.start`,
  )
  return c.json({
    org,
    rooms: rooms.map((room) => ({ id: room.id, ...roomInput.parse(room) })),
    bookings,
  })
})
app.get('/mine', async (c) => {
  const current = await user(c)
  return c.json(
    await rows<Booking>(
      db,
      sql`select a.*, r.name hall,b.name company from bookings a join rooms r on r.id=a.room join businesses b on b.id=r.business where a.phone=${current} order by a.date desc,a.start desc`,
    ),
  )
})
app.post('/book/:business', async (c) => {
  const current = await user(c)
  const data = reservation
    .extend({ move: z.object({ id, version: z.number().int() }).optional() })
    .parse(await c.req.json())
  return c.json(await reserve(id.parse(c.req.param('business')), current, data, data.move), 201)
})
app.post('/cancel/:id', async (c) =>
  c.json(
    await change(id.parse(c.req.param('id')), {
      user: await user(c),
      version: z.object({ version: z.number().int().positive() }).parse(await c.req.json()).version,
    }),
  ),
)
app.post('/webhook', async (c) => {
  const body = await c.req.text()
  if (!valid(body, c.req.header('x-signature') ?? '')) fail('Неверная подпись', 403)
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
export default app
