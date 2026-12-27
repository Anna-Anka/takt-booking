import type { Booking } from '@shared/model'
import { time } from '@shared/time'
import s from '../slots.module.css'

type Props = {
  item: Booking
  admin: boolean
  moving: boolean
  onOpen: () => void
}

export function OccupiedCell({ item, admin, moving, onOpen }: Props) {
  const duration = item.end - item.start

  return (
    <button
      disabled={!admin || moving}
      className={s.busy}
      style={{ gridColumn: 'span ' + duration }}
      onClick={onOpen}
    >
      {admin ? '+' + item.phone : 'Занято'}
      <br />
      {time(item.start)}–{time(item.end)}
    </button>
  )
}
