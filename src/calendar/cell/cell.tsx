import { type Room, type Booking } from '../../../shared/model'
import { schedule, instant, time } from '../../../shared/time'
import { quote, rub } from '../../../shared/pricing'
import type { Panel } from '../use-calendar'
import s from './cell.module.css'

type Props = {
  date: string
  room: Room
  start: number
  item?: Booking
  admin: boolean
  moving: boolean
  show: (panel: Panel) => void
}

export default function Cell({ date, room, start, item, admin, moving, show }: Props) {
  if (item) {
    if (item.start !== start) return null

    return (
      <button
        disabled={!admin || moving}
        className={s.busy}
        style={{ gridColumn: 'span ' + (item.end - item.start) }}
        onClick={() => show({ type: 'details', item })}
      >
        {admin ? '+' + item.phone : 'Занято'}
        <br />
        {time(start)}–{time(item.end)}
      </button>
    )
  }

  const price = quote(schedule(room, date), start, start + 1)

  if (price === null || instant(date, start) <= Date.now()) return <span className={s.closed} />

  const formatted = rub(price)

  return (
    <button
      className={s.slot}
      aria-label={room.name + ' ' + time(start) + ' ' + formatted}
      onClick={() => show({ type: 'reserve', room: room.id, start })}
    >
      {time(start)}
      <br />
      {formatted}
    </button>
  )
}
