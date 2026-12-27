import type { Booking, Room } from '@shared/model'
import type { Panel } from '../use-calendar'
import { Cell } from '../cell'
import s from './room-row.module.css'

type Props = {
  room: Room
  slots: number[]
  occupied?: Map<number, Booking>
  date: string
  moving: boolean
  admin: boolean
  show: (panel: Panel) => void
}

export function RoomRow({ room, slots, occupied, date, moving, admin, show }: Props) {
  function editRoom() {
    show({ type: 'editor', room })
  }

  return (
    <div className={s.line}>
      <div className={s.head}>
        {room.name}
        {admin && (
          <button
            className="quiet"
            onClick={editRoom}
          >
            Настроить
          </button>
        )}
      </div>
      {slots.map((start) => (
        <Cell
          key={start}
          start={start}
          room={room}
          date={date}
          item={occupied?.get(start)}
          moving={moving}
          admin={admin}
          show={show}
        />
      ))}
      {!slots.length && <span>Выходной</span>}
    </div>
  )
}
