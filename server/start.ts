import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { app } from './app'
import { migrate } from './db'
import { deliver } from './events'
import { Hono } from 'hono'

await migrate()

const web = new Hono()

web.route('/', app)
web.use('*', serveStatic({ root: './dist' }))
web.get('*', serveStatic({ path: './dist/index.html' }))

serve({ fetch: web.fetch, hostname: '127.0.0.1', port: 3100 })
console.log('http://127.0.0.1:3100')

const url = process.env.WEBHOOK_URL

if (url) {
  const tick = async () => {
    try {
      await deliver(url)
    } catch (error) {
      console.error(error)
    }

    setTimeout(tick, 1000)
  }

  void tick()
}
