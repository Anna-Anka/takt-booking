import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { app } from './app'
import { migrate, pool } from './db'
import { deliver } from './events'

const hostname = '127.0.0.1'
const port = 3100
const address = `http://${hostname}:${port}`
const instance = createHash('sha256').update(process.cwd()).digest('hex')

const web = new Hono()

web.get('/_booking/instance', (c) => c.text(instance))
web.route('/', app)
web.use('*', serveStatic({ root: './dist' }))
web.get('*', serveStatic({ path: './dist/index.html' }))

async function isCurrentProject() {
  try {
    const response = await fetch(address + '/_booking/instance', {
      redirect: 'error',
      signal: AbortSignal.timeout(1500),
    })

    return response.ok && (await response.text()) === instance
  } catch {
    return false
  }
}

async function deliverEvents(url: string) {
  try {
    await deliver(url)
  } catch (error) {
    console.error(error)
  }

  setTimeout(() => deliverEvents(url), 1000)
}

async function start() {
  if (!existsSync('dist/index.html')) {
    throw new Error('Сначала соберите приложение командой npm run build.')
  }

  await migrate()

  const server = serve({ fetch: web.fetch, hostname, port })

  await once(server, 'listening')
  console.log('Такт запущен · ' + address)

  if (process.env.WEBHOOK_URL) {
    void deliverEvents(process.env.WEBHOOK_URL)
  }
}

try {
  await start()
} catch (error) {
  await pool.end()

  const code = (error as NodeJS.ErrnoException).code

  if (code === 'EADDRINUSE' && (await isCurrentProject())) {
    console.log('Такт уже запущен · ' + address)
  } else {
    process.exitCode = 1

    if (code === 'EADDRINUSE') {
      console.error('Порт 3100 занят другим приложением. Освободите порт и повторите npm start.')
    } else if (code === 'ECONNREFUSED') {
      console.error('PostgreSQL недоступен. Проверьте подключение или запустите npm run db.')
    } else {
      console.error(error)
    }
  }
}
