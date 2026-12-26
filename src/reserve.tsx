import { useState } from 'react'
import { instant, time, quote, rub, schedule, type Booking, type Room } from '../shared/model'
import { useAccount, useAction } from './api'
import Login from './login'
type Props = {
  date: string
  room: Room
  start: number
  bookings: Booking[]
  admin: boolean
  business: string
  move?: Booking
  done: () => void
}
export default function Reserve({
  date,
  room,
  start,
  bookings,
  admin,
  business,
  move,
  done,
}: Props) {
  const { data } = useAccount()
  const action = useAction(done)
  const day = schedule(room, date)
  const taken = bookings.filter(
    (item) => item.room === room.id && (!move || item.id !== move.id) && item.end > start,
  )
  const limit = Math.min(day?.close ?? 0, ...taken.map((item) => item.start))
  const options = Array.from({ length: Math.max(0, limit - start) }, (_, i) => start + i + 1)
  const [end, setEnd] = useState(move ? start + move.end - move.start : Math.min(limit, start + 2))
  const price = quote(day, start, end)
  const [review, setReview] = useState(price)
  const changed = review !== price
  const label = move ? 'Подтвердить перенос' : 'Забронировать'
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (changed) {
      action.reset()
      setReview(price)
      return
    }
    const phone = new FormData(event.currentTarget).get('phone') ?? undefined
    action.mutate({
      path: '/book/' + business,
      data: {
        date,
        start,
        end,
        room: room.id,
        price,
        phone,
        move: move && { id: move.id, version: move.version },
      },
    })
  }
  function choose(value: number) {
    setEnd(value)
    setReview(quote(day, start, value))
    action.reset()
  }
  if (!day || !options.length || instant(date, start) <= Date.now() || start < day.open)
    return <p role="alert">Время недоступно. Выберите другой интервал.</p>
  return (
    <>
      <h2>{room.name}</h2>
      <p>
        {date} · с {time(start)} МСК
      </p>
      {move && (
        <p>
          Перенос для +{move.phone} · было {(move.end - move.start) / 2} ч · {rub(move.price)}
        </p>
      )}
      {end > limit && (
        <p role="alert">
          Прежняя длительность недоступна. Выберите другое время окончания или начало.
        </p>
      )}
      <label>
        Окончание
        <select
          value={end}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {!options.includes(end) && <option value={end}>Выберите время</option>}
          {options.map((value) => (
            <option
              key={value}
              value={value}
            >
              {time(value)} · {(value - start) / 2} ч · {rub(quote(day, start, value)!)}
            </option>
          ))}
        </select>
      </label>
      {price && end <= limit && (
        <>
          {start < day.split && (
            <p>
              {time(start)}–{time(Math.min(end, day.split))} · {rub(day.first)}/ч
            </p>
          )}
          {end > day.split && (
            <p>
              {time(Math.max(start, day.split))}–{time(end)} · {rub(day.second)}/ч
            </p>
          )}
          {end - start >= day.threshold && day.discount > 0 && (
            <p>Скидка за длительность · {day.discount}%</p>
          )}
          <h2>Итого {rub(price)}</h2>
          {!data?.phone ? (
            <Login />
          ) : (
            <form onSubmit={submit}>
              {admin && !move && (
                <label>
                  Телефон клиента
                  <input
                    name="phone"
                    type="tel"
                    placeholder="+7 999 000-00-00"
                    required
                  />
                </label>
              )}
              {!admin && <p>Ваш телефон · +{data.phone}</p>}
              {changed && <p role="alert">Стоимость изменилась. Проверьте новую сумму.</p>}
              {action.error && <p role="alert">{action.error.message}</p>}
              <button disabled={action.isPending}>{changed ? 'Принять новую цену' : label}</button>
            </form>
          )}
        </>
      )}
    </>
  )
}
