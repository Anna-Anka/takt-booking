import { roomInput } from '../shared/model'
import { HTTPException } from 'hono/http-exception'
import type { z } from 'zod'
import {
  instant,
  quote,
  schedule,
  rub,
  time,
  type Booking,
  type Room,
  type reservation,
} from '../shared/model'
import { db, one, rows, sql, type Connection } from './db'

export function fail(message: string, status: 400 | 401 | 403 | 404 | 409 = 409): never {
  throw new HTTPException(status, { message })
}
export async function saveRoom(business: string, room: Omit<Room, 'id'>, id?: string) {
  return db.transaction(async (tx) => {
    const data = JSON.stringify(room.days)
    if (!id)
      return one<Room>(
        tx,
        sql`insert into rooms(business,name,days) values(${business},${room.name},${data}::jsonb) returning *`,
      )
    if (
      !(await one(tx, sql`select id from rooms where id=${id} and business=${business} for update`))
    )
      fail('Зал не найден', 404)
    const active = await rows<Booking>(
      tx,
      sql`select * from bookings where room=${id} and status!='cancelled' and date>=to_char(now() at time zone 'Europe/Moscow','YYYY-MM-DD')`,
    )
    for (const item of active) {
      if (
        instant(item.date, item.end) > Date.now() &&
        !quote(schedule({ ...room, id }, item.date), item.start, item.end)
      )
        fail('За пределами расписания останется бронь ' + item.date + ' в ' + time(item.start))
    }
    return one<Room>(
      tx,
      sql`update rooms set name=${room.name}, days=${data}::jsonb where id=${id} returning *`,
    )
  })
}
async function emit(tx: Connection, business: string, event: string, booking: Booking) {
  const payload = JSON.stringify({ business, event, booking })
  await tx.execute(sql`insert into outbox(payload) values(${payload}::jsonb)`)
}
export async function reserve(
  business: string,
  user: string,
  details: z.infer<typeof reservation>,
  move?: { id: string; version: number },
) {
  return db.transaction(async (tx) => {
    const { room, date, start, end, price } = details
    const hall = await one<Room & { owner: string }>(
      tx,
      sql`select r.*,b.owner from rooms r join businesses b on b.id=r.business where r.id=${room} and b.id=${business} for update of r`,
    )
    if (!hall) fail('Зал не найден', 404)
    if ((move || details.phone) && hall.owner !== user) fail('Доступ запрещён', 403)
    if (instant(date, start) <= Date.now()) fail('Выберите будущее время')
    const total = quote(schedule({ ...hall, ...roomInput.parse(hall) }, date), start, end)
    if (!total) fail('Зал закрыт в это время')
    if (total !== price) fail('Тариф изменился. Проверьте новую цену и подтвердите ещё раз.')
    let result
    if (move) {
      const prev = await one<Booking & { hall: string }>(
        tx,
        sql`select a.*, r.name hall from bookings a join rooms r on r.id=a.room where a.id=${move.id} and r.business=${business} for update of a`,
      )
      if (!prev) fail('Бронь не найдена', 404)
      if (
        prev.status === 'cancelled' ||
        prev.version !== move.version ||
        instant(prev.date, prev.start) <= Date.now()
      )
        fail('Бронь уже изменилась или началась')
      if (prev.room === room && prev.date === date && prev.start === start && prev.end === end)
        fail('Выберите другое время или зал')
      const note =
        'До переноса · ' +
        prev.hall +
        ' · ' +
        prev.date +
        ' · ' +
        time(prev.start) +
        '–' +
        time(prev.end) +
        ' · ' +
        rub(prev.price)
      result = await one<Booking>(
        tx,
        sql`update bookings set room=${room},date=${date},start=${start},"end"=${end},price=${price},history=history||jsonb_build_array(${note}::text),version=version+1 where id=${move.id} returning *`,
      )
    } else {
      result = await one<Booking>(
        tx,
        sql`insert into bookings(room,date,start,"end",phone,price) values(${room},${date},${start},${end},${details.phone ?? user},${price}) returning *`,
      )
    }
    if (!result) fail('Не удалось сохранить')
    await emit(tx, business, move ? 'updated' : 'created', result)
    return result
  })
}
export async function change(
  id: string,
  actor:
    | { user: string; version: number }
    | { business: string; eventId: string; version: number; status: 'confirmed' | 'cancelled' },
) {
  return db.transaction(async (tx) => {
    const external = 'business' in actor
    const item = await one<Booking & { business: string; owner: string }>(
      tx,
      sql`select a.*,r.business,b.owner from bookings a join rooms r on r.id=a.room join businesses b on b.id=r.business where a.id=${id} and ${external ? sql`r.business=${actor.business}` : sql`(b.owner=${actor.user} or a.phone=${actor.user})`} for update of a`,
    )
    if (!item) fail('Бронь не найдена', 404)
    if (external) {
      const inserted = await one(
        tx,
        sql`insert into receipts values(${actor.business},${actor.eventId}) on conflict do nothing returning id`,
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
      sql`update bookings set status=${status},version=version+1 where id=${id} returning *`,
    )
    if (!external && saved) await emit(tx, item.business, 'cancelled', saved)
    return { status }
  })
}
