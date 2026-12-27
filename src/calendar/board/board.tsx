import { buildGrid } from './grid'
import { type Room, type Booking } from '@shared/model'
import { time, today } from '@shared/time'
import { DAY_MS } from '@shared/units'
import type { Panel } from '../use-calendar'
import { RoomRow } from '../room-row'
import s from './board.module.css'

type Props = {
  date: string
  rooms: Room[]
  bookings: Booking[]
  admin: boolean
  move?: Booking
  show: (panel: Panel) => void
  setDate: (value: string) => void
}

export function Board({ rooms, bookings, date, admin, move, show, setDate }: Props) {
  const { occupied, slots, ended } = buildGrid({ rooms, bookings, date, move })

  function tomorrow() {
    setDate(today(Date.now() + DAY_MS))
  }

  return (
    <>
      {ended ? (
        <p>
          На эту дату время уже прошло.{' '}
          <button
            className="quiet"
            onClick={tomorrow}
          >
            Перейти на завтра
          </button>
        </p>
      ) : (
        <p>
          {slots.length
            ? 'Выберите начало брони в свободной ячейке. Длительность и итоговая цена — на следующем шаге.'
            : 'В этот день все залы закрыты.'}
        </p>
      )}

      <div className={s.board}>
        <div
          className={s.grid}
          style={{
            gridTemplateColumns: 'var(--hall) repeat(' + Math.max(1, slots.length) + ', 94px)',
          }}
        >
          <strong className={s.head}>Залы · {rooms.length}</strong>
          {slots.map((start) => (
            <small key={start}>{time(start)}</small>
          ))}
          {!slots.length && <span />}
          {rooms.map((room) => (
            <RoomRow
              key={room.id}
              room={room}
              slots={slots}
              occupied={occupied.get(room.id)}
              date={date}
              moving={!!move}
              admin={admin}
              show={show}
            />
          ))}
        </div>
      </div>
      <p>Зелёные ячейки свободны · сиреневые заняты · серые недоступны</p>
    </>
  )
}
