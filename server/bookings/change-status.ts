import { db, one, sql } from '../db'
import { fail } from '../errors'
import { emit } from './emit'
import { instant } from '@shared/time'
import { type Booking } from '@shared/model'

type UserCancellation = {
  user: string
  version: number
}

type ExternalChange = {
  business: string
  eventId: string
  version: number
  status: 'confirmed' | 'cancelled'
}

type CompanyBooking = Booking & {
  business: string
}

export async function change(id: string, actor: UserCancellation | ExternalChange) {
  return db.transaction(async (tx) => {
    const external = 'business' in actor
    const access = external
      ? sql`r.business=${actor.business}`
      : sql`(b.owner=${actor.user} or a.phone=${actor.user})`

    const item = await one<CompanyBooking>(
      tx,
      sql`
        select a.*, r.business
        from bookings a
        join rooms r on r.id=a.room
        join businesses b on b.id=r.business
        where a.id=${id}
        and ${access}
        for update of a
      `,
    )

    if (!item) {
      fail('Бронь не найдена', 404)
    }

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

      if (!inserted) {
        return { duplicate: true }
      }

      if (actor.version < item.version) {
        return { stale: true }
      }

      if (actor.version > item.version) {
        fail('Ожидается предыдущая версия')
      }
    }

    if (!external && item.status !== 'cancelled' && actor.version !== item.version) {
      fail('Бронь изменилась. Проверьте обновлённые данные.')
    }

    const status = external ? actor.status : 'cancelled'

    if (item.status === 'cancelled' || item.status === status) {
      return { unchanged: true }
    }

    if (instant(item.date, item.start) <= Date.now()) {
      fail('Бронирование уже началось')
    }

    const saved = await one<Booking>(
      tx,
      sql`
        update bookings
        set status=${status}, version=version+1
        where id=${id}
        returning *
      `,
    )

    if (!external && saved) {
      await emit({ tx, business: item.business, event: 'cancelled', booking: saved })
    }

    return { status }
  })
}
