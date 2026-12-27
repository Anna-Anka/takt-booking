import { OccupiedCell } from '../occupied-cell/occupied-cell'
import { type Room, type Booking } from '@shared/model'
import { schedule, instant, time } from '@shared/time'
import { quote, rub } from '@shared/pricing'
import type { Panel } from '../use-calendar'
import s from '../slots.module.css'

type Props = {
  date: string
  room: Room
  start: number
  item?: Booking
  admin: boolean
  moving: boolean
  show: (panel: Panel) => void
}

export function Cell({ date, room, start, item, admin, moving, show }: Props) {
  if (item) {
    if (item.start !== start) {
      return null
    }

    return (
      <OccupiedCell
        item={item}
        admin={admin}
        moving={moving}
        onOpen={() => show({ type: 'details', item })}
      />
    )
  }

  const price = quote(schedule(room, date), start, start + 1)
  const hasStarted = instant(date, start) <= Date.now()

  if (price === null || hasStarted) {
    return <span className={s.closed} />
  }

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
