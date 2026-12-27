import { instant, time } from '@shared/time'
import { rub } from '@shared/pricing'
import { SLOTS_PER_HOUR } from '@shared/units'
import { ConfirmBooking } from '../confirm-booking/confirm-booking'
import { EndTime } from '../end-time/end-time'
import { PriceSummary } from '../price-summary/price-summary'
import { useReservation, type ReservationProps } from '../use-reservation'

export function Reserve(props: ReservationProps) {
  const { admin, start, move, room, date } = props
  const { day, limit, end, options, price, choose, confirmation } = useReservation(props)
  const started = instant(date, start) <= Date.now()

  if (!day || start < day.open || !options.length || started) {
    return <p role="alert">Время недоступно. Выберите другой интервал.</p>
  }

  return (
    <>
      <h2>{room.name}</h2>
      <p>
        {date} · с {time(start)} МСК
      </p>
      {move && (
        <p>
          Перенос для +{move.phone} · было {(move.end - move.start) / SLOTS_PER_HOUR} ч ·{' '}
          {rub(move.price)}
        </p>
      )}
      {end > limit && (
        <p role="alert">
          Прежняя длительность недоступна. Выберите другое время окончания или начало.
        </p>
      )}

      <EndTime
        day={day}
        start={start}
        end={end}
        options={options}
        choose={choose}
      />

      {price && end <= limit && (
        <>
          <PriceSummary
            day={day}
            start={start}
            end={end}
            price={price}
          />
          <ConfirmBooking
            admin={admin}
            moving={!!move}
            {...confirmation}
          />
        </>
      )}
    </>
  )
}
