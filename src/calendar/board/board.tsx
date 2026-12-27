import { buildGrid } from './grid'
import { type Room, type Booking } from '../../../shared/model'
import { time, today } from '../../../shared/time'
import { DAY_MS } from '../../../shared/units'
import type { Panel } from '../use-calendar'
import Cell from '../cell/cell'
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

export default function Board({ rooms, bookings, date, admin, move, show, setDate }: Props) {
  const { occupied, slots, ended } = buildGrid(rooms, bookings, date, move)

  return (
    <>
      {ended ? (
        <p>
          На эту дату время уже прошло.{' '}
          <button
            className="quiet"
            onClick={() => setDate(today(Date.now() + DAY_MS))}
          >
            Перейти на завтра
          </button>
        </p>
      ) : (
        <p>
          Выберите начало брони в свободной ячейке. Длительность и итоговая цена — на следующем
          шаге.
        </p>
      )}
      {!slots.length && <p>В этот день все залы закрыты.</p>}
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
            <div
              key={room.id}
              className={s.line}
            >
              <div className={s.head}>
                {room.name}
                {admin && (
                  <button
                    className="quiet"
                    onClick={() => show({ type: 'editor', room })}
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
                  item={occupied.get(room.id)?.get(start)}
                  moving={!!move}
                  admin={admin}
                  show={show}
                />
              ))}
              {!slots.length && <span>Выходной</span>}
            </div>
          ))}
        </div>
      </div>
      <p>Зелёные ячейки свободны · сиреневые заняты · серые недоступны</p>
    </>
  )
}
