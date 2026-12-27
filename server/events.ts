import { createHmac, timingSafeEqual } from 'node:crypto'
import { db, rows, sql } from './db'

type QueuedEvent = {
  id: string
  payload: object
  attempts: number
}

const MAX_ATTEMPTS = 6
const BATCH_SIZE = 20
const TIMEOUT_MS = 3000
const RETRY_DELAY_MS = 2000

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
  const batch = await rows<QueuedEvent>(
    db,
    sql`
      select *
      from outbox
      where due<=now()
      and attempts < ${MAX_ATTEMPTS}
      order by due
      limit ${BATCH_SIZE}
    `,
  )

  await Promise.all(
    batch.map(async (event) => {
      const body = JSON.stringify({ eventId: event.id, ...event.payload })
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-signature': sign(body) },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }).catch(() => null)

      const due = response?.ok
        ? null
        : new Date(Date.now() + RETRY_DELAY_MS * 2 ** event.attempts).toISOString()

      await db.execute(
        sql`
          update outbox
          set attempts=attempts+1, due=${due}
          where id=${event.id}
          and due is not null
        `,
      )
    }),
  )
}
