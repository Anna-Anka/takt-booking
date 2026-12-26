import { createHmac, timingSafeEqual } from 'node:crypto'
import { db, rows, sql } from './db'
const secret = process.env.WEBHOOK_SECRET || 'local-demo'
export function sign(body: string) {
  return createHmac('sha256', secret).update(body).digest('hex')
}
export function valid(body: string, signature: string) {
  return (
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(Buffer.from(sign(body)), Buffer.from(signature))
  )
}
export async function deliver(url: string) {
  const batch = await rows<{ id: string; payload: object; attempts: number }>(
    db,
    sql`select * from outbox where due<=now() and attempts<6 order by due limit 20`,
  )
  await Promise.all(
    batch.map(async (event) => {
      const body = JSON.stringify({ eventId: event.id, ...event.payload })
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-signature': sign(body) },
        body,
        signal: AbortSignal.timeout(3000),
      }).catch(() => null)
      const due = response?.ok
        ? null
        : new Date(Date.now() + 2000 * 2 ** event.attempts).toISOString()
      await db.execute(
        sql`update outbox set attempts=attempts+1,due=${due} where id=${event.id} and due is not null`,
      )
    }),
  )
}
