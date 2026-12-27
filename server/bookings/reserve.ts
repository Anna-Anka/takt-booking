import { db, one, sql } from '../db'
import { fail } from '../errors'
import { emit } from './emit'
import type { Connection } from '../db'
import type { z } from 'zod'
import { roomInput, type Booking, type Room, type reservation } from '@shared/model'
import { instant, schedule, time } from '@shared/time'
import { quote, rub } from '@shared/pricing'

type OwnedRoom = Room & {
  owner: string
}

type Reservation = z.infer<typeof reservation>
type Move = {
  id: string
  version: number
}

async function moveBooking(tx: Connection, business: string, details: Reservation, move: Move) {
  const { room, date, start, end, price } = details
  const prev = await one<Booking>(
    tx,
    sql`
      select a.*, r.name hall
      from bookings a
      join rooms r on r.id=a.room
      where a.id=${move.id}
      and r.business=${business}
      for update of a
    `,
  )

  if (!prev) {
    fail('Бронь не найдена', 404)
  }

  if (
    prev.status === 'cancelled' ||
    prev.version !== move.version ||
    instant(prev.date, prev.start) <= Date.now()
  ) {
    fail('Бронь уже изменилась или началась')
  }

  if (prev.room === room && prev.date === date && prev.start === start && prev.end === end) {
    fail('Выберите другое время или зал')
  }

  const note = [
    'До переноса',
    prev.hall,
    prev.date,
    time(prev.start) + '–' + time(prev.end),
    rub(prev.price),
  ].join(' · ')

  return one<Booking>(
    tx,
    sql`
      update bookings
      set room=${room}, date=${date}, start=${start}, "end"=${end}, price=${price},
          history=history||jsonb_build_array(${note}::text),
          version=version+1
      where id=${move.id}
      returning *
    `,
  )
}

export async function reserve(business: string, user: string, details: Reservation, move?: Move) {
  return db.transaction(async (tx) => {
    const { room, date, start, end, price } = details
    const hall = await one<OwnedRoom>(
      tx,
      sql`
        select r.*, b.owner
        from rooms r
        join businesses b on b.id=r.business
        where r.id=${room}
        and b.id=${business}
        for update of r
      `,
    )

    if (!hall) {
      fail('Зал не найден', 404)
    }

    if ((move || details.phone) && hall.owner !== user) {
      fail('Доступ запрещён', 403)
    }

    if (instant(date, start) <= Date.now()) {
      fail('Выберите будущее время')
    }

    const total = quote(schedule({ ...hall, ...roomInput.parse(hall) }, date), start, end)

    if (!total) {
      fail('Зал закрыт в это время')
    }

    if (total !== price) {
      fail('Тариф изменился. Проверьте новую цену и подтвердите ещё раз.')
    }

    let result

    if (move) {
      result = await moveBooking(tx, business, details, move)
    } else {
      result = await one<Booking>(
        tx,
        sql`
          insert into bookings(room, date, start, "end", phone, price)
          values(${room}, ${date}, ${start}, ${end}, ${details.phone ?? user}, ${price})
          returning *
        `,
      )
    }

    if (!result) {
      fail('Не удалось сохранить')
    }

    await emit(tx, business, move ? 'updated' : 'created', result)

    return result
  })
}
