import { useAccount } from '../../api'
import { instant, time } from '../../../shared/time'
import { rub, quote } from '../../../shared/pricing'
import Login from '../../auth/login/login'
import PriceSummary from '../price-summary/price-summary'
import { useReservation, type ReservationProps } from '../use-reservation'

export default function Reserve(props: ReservationProps) {
  const { admin, start, move, room, date } = props
  const { data } = useAccount()
  const { day, limit, end, options, price, changed, label, action, submit, choose } =
    useReservation(props)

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
          <PriceSummary
            day={day}
            start={start}
            end={end}
            price={price}
          />{' '}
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
