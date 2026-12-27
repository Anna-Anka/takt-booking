import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { fail } from './errors'
import { accountRoutes } from './account'
import { roomRoutes } from './rooms/routes'
import { bookingRoutes } from './bookings/routes'

export const app = new Hono().basePath('/api')

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ message: error.message }, error.status)
  }

  if (error instanceof z.ZodError || error instanceof SyntaxError) {
    return c.json({ message: 'Проверьте данные, номер телефона и расписание' }, 400)
  }

  const code = (error.cause as { code?: string })?.code

  if (code === '23P01') {
    return c.json({ message: 'Это время уже занято. Выберите другое.' }, 409)
  }

  if (code === '23505') {
    return c.json({ message: 'Такое название или компания уже существует' }, 409)
  }

  console.error(error)

  return c.json({ message: 'Ошибка сервера' }, 500)
})

app.use('*', async (c, next) => {
  if (c.req.method !== 'GET' && !c.req.header('content-type')?.startsWith('application/json')) {
    fail('Ожидается JSON', 400)
  }

  c.header('Cache-Control', 'no-store')
  await next()
})

app.route('/', accountRoutes)
app.route('/', roomRoutes)
app.route('/', bookingRoutes)
