import { OccupiedCell } from '../occupied-cell'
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
  function openReservation() {
    show({ type: 'reserve', room: room.id, start })
  }

  if (item) {
    if (item.start !== start) {
      return null
    }

    const booking = item

    function openDetails() {
      show({ type: 'details', item: booking })
    }

    return (
      <OccupiedCell
        item={item}
        admin={admin}
        moving={moving}
        onOpen={openDetails}
      />
    )
  }

  const price = quote({ day: schedule(room, date), start, end: start + 1 })
  const hasStarted = instant(date, start) <= Date.now()

  if (price === null || hasStarted) {
    return <span className={s.closed} />
  }

  const formatted = rub(price)

  return (
    <button
      className={s.slot}
      aria-label={room.name + ' ' + time(start) + ' ' + formatted}
      onClick={openReservation}
    >
      {time(start)}
      <br />
      {formatted}
    </button>
  )
}
