import { Hono, type Context } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { z } from 'zod'
import { phone, title, type Business } from '@shared/model'
import { db, one, sql } from './db'
import { fail } from './errors'

const SESSION_SECONDS = 24 * 60 * 60

export const accountRoutes = new Hono()

async function session(c: Context) {
  const token = getCookie(c, 'session')

  if (!token) {
    return
  }

  return (
    await one<{ phone: string }>(
      db,
      sql`select phone from sessions where token=${token} and expires>now()`,
    )
  )?.phone
}

export async function user(c: Context) {
  return (await session(c)) ?? fail('Войдите снова', 401)
}

async function business(owner: string) {
  return one<Business>(db, sql`select id,name from businesses where owner=${owner}`)
}

export async function admin(c: Context) {
  return (await business(await user(c))) ?? fail('Нет доступа', 403)
}

accountRoutes.post('/login', async (c) => {
  const data = z.object({ phone, code: z.literal('0000') }).parse(await c.req.json())
  const token = crypto.randomUUID()

  await db.execute(sql`insert into sessions(token,phone) values(${token},${data.phone})`)
  setCookie(c, 'session', token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  })

  return c.json({ ok: true })
})

accountRoutes.post('/logout', async (c) => {
  await db.execute(sql`delete from sessions where token=${getCookie(c, 'session') ?? ''}`)
  deleteCookie(c, 'session', { path: '/' })

  return c.json({ ok: true })
})

accountRoutes.get('/me', async (c) => {
  const current = await session(c)

  return c.json(current ? { phone: current, business: await business(current) } : {})
})

accountRoutes.post('/businesses', async (c) => {
  const { name } = z.object({ name: title }).parse(await c.req.json())
  const owner = await user(c)

  return c.json(
    await one(
      db,
      sql`
        insert into businesses(name, owner)
        values(${name}, ${owner})
        returning id, name
      `,
    ),
    201,
  )
})
