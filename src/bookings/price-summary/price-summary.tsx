import { time } from '../../../shared/time'
import { rub, portions } from '../../../shared/pricing'
import { type Day } from '../../../shared/model'

type Props = { day: Day; start: number; end: number; price: number }

export default function PriceSummary({ day, start, end, price }: Props) {
  return (
    <>
      {' '}
      {portions(day, start, end).map((part) => (
        <p key={part.start}>
          {time(part.start)}–{time(part.end)} · {rub(part.rate)}/ч
        </p>
      ))}
      {end - start >= day.threshold && day.discount > 0 && (
        <p>Скидка за длительность · {day.discount}%</p>
      )}
      <h2>Итого {rub(price)}</h2>
    </>
  )
}
