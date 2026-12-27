import { type Connection, sql } from '../db'
import type { Booking } from '../../shared/model'

export async function emit(tx: Connection, business: string, event: string, booking: Booking) {
  const payload = JSON.stringify({ business, event, booking })

  await tx.execute(sql`insert into outbox(payload) values(${payload}::jsonb)`)
}
