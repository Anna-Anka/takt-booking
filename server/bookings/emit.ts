import { type Connection, sql } from '../db'
import type { Booking } from '@shared/model'

type BookingEvent = {
  tx: Connection
  business: string
  event: 'created' | 'updated' | 'cancelled'
  booking: Booking
}

export async function emit({ tx, business, event, booking }: BookingEvent) {
  const payload = JSON.stringify({ business, event, booking })

  await tx.execute(sql`insert into outbox(payload) values(${payload}::jsonb)`)
}
