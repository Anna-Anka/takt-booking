import { today, instant } from '@shared/time'
import { quote } from '@shared/pricing'
import { type Room, type Business } from '@shared/model'
import { db, migrate, one, sql, pool } from './db'
import { reserve } from './bookings/reserve'

await migrate()
const owner = '79000000001'
const client = '79000000002'
const date = today(instant(today(), 0) + 86400000)
const business = await one<Business>(
  db,
  sql`
    insert into businesses(name, owner)
    values('Ипанема', ${owner}) on conflict(owner) do nothing
    returning id, name
  `,
)

if (business) {
  const names = ['Атриум', 'Веранда', 'Зеркальный', 'Лофт', 'Мансарда', 'Паркет']

  for (const [index, name] of names.entries()) {
    const day = {
      open: 18,

      close: 44,
      bands: [
        { end: 24, rate: 80000 + index * 10000 },
        { end: 36, rate: 100000 + index * 10000 },
        { end: 44, rate: 150000 + index * 10000 },
      ],
      threshold: 4,
      discount: 10,
    }

    const room = await one<Room>(
      db,
      sql`
        insert into rooms(name, business, days)
        values(${name}, ${business.id}, ${JSON.stringify(Array(7).fill(day))}::jsonb)
        returning *
      `,
    )

    if (!room) {
      throw Error('Не создан зал')
    }

    for (const start of [18 + index * 3, 36 + index]) {
      const end = start + 2

      await reserve({
        business: business.id,
        user: owner,
        details: {
          room: room.id,
          date,
          start,
          end,
          price: quote({ day, start, end })!,
          phone: client,
        },
      })
    }
  }

  console.log('Клиентская страница http://127.0.0.1:3100/b/' + business.id)
} else {
  console.log('У администратора уже есть студия. Данные сохранены без изменений.')
}

await pool.end()
