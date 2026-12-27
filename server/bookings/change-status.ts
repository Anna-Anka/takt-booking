import { db, one, sql } from '../db'
import { fail } from '../errors'
import { emit } from './emit'
import { instant } from '../../shared/time'
import { type Booking } from '../../shared/model'

export async function change(
  id: string,
  actor:
    | { user: string; version: number }
    | { business: string; eventId: string; version: number; status: 'confirmed' | 'cancelled' },
) {
  return db.transaction(async (tx) => {
    const external = 'business' in actor
    const access = external
      ? sql`r.business=${actor.business}`
      : sql`(b.owner=${actor.user} or a.phone=${actor.user})`

    const item = await one<Booking & { business: string; owner: string }>(
      tx,
      sql`
        select a.*, r.business, b.owner
        from bookings a
        join rooms r on r.id=a.room
        join businesses b on b.id=r.business
        where a.id=${id}
        and ${access}
        for update of a
      `,
    )

    if (!item) fail('Бронь не найдена', 404)
    if (external) {
      const inserted = await one(
        tx,
        sql`
          insert into receipts
          values(${actor.business}, ${actor.eventId})
          on conflict do nothing
          returning id
        `,
      )

      if (!inserted) return { duplicate: true }
      if (actor.version < item.version) return { stale: true }
      if (actor.version > item.version) fail('Ожидается предыдущая версия')
    }

    if (!external && item.status !== 'cancelled' && actor.version !== item.version)
      fail('Бронь изменилась. Проверьте обновлённые данные.')

    const status = external ? actor.status : 'cancelled'

    if (item.status === 'cancelled' || item.status === status) return { unchanged: true }
    if (instant(item.date, item.start) <= Date.now()) fail('Бронирование уже началось')

    const saved = await one<Booking>(
      tx,
      sql`
        update bookings
        set status=${status}, version=version+1
        where id=${id}
        returning *
      `,
    )

    if (!external && saved) await emit(tx, item.business, 'cancelled', saved)

    return { status }
  })
}
