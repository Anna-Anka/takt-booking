import { db, one, sql } from '../db'
import { fail } from '../errors'
import { rows } from '../db'
import { instant, schedule, time } from '@shared/time'
import { quote } from '@shared/pricing'
import { type Room, type Booking } from '@shared/model'

type SaveRoomInput = {
  business: string
  room: Omit<Room, 'id'>
  id?: string
}

export async function saveRoom({ business, room, id }: SaveRoomInput) {
  return db.transaction(async (tx) => {
    const data = JSON.stringify(room.days)

    if (!id) {
      return one<Room>(
        tx,
        sql`
          insert into rooms(business, name, days)
          values(${business}, ${room.name}, ${data}::jsonb)
          returning *
        `,
      )
    }

    if (
      !(await one(tx, sql`select id from rooms where id=${id} and business=${business} for update`))
    ) {
      fail('Зал не найден', 404)
    }

    const active = await rows<Booking>(
      tx,
      sql`
        select *
        from bookings
        where room=${id}
        and status!='cancelled'
        and date>=to_char(now() at time zone 'Europe/Moscow', 'YYYY-MM-DD')
      `,
    )

    for (const item of active) {
      if (
        instant(item.date, item.end) > Date.now() &&
        !quote({ day: schedule({ ...room, id }, item.date), start: item.start, end: item.end })
      ) {
        fail('За пределами расписания останется бронь ' + item.date + ' в ' + time(item.start))
      }
    }

    return one<Room>(
      tx,
      sql`
        update rooms
        set name=${room.name}, days=${data}::jsonb
        where id=${id}
        returning *
      `,
    )
  })
}
