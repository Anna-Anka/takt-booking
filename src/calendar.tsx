import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  type Room,
  type Business,
  type Booking,
  instant,
  today,
  time,
  schedule,
  rub,
  quote,
} from '../shared/model'
import { useData } from './api'
import Editor from './editor'
import Reserve from './reserve'
import Modal from './modal'
import Details from './details'
import s from './calendar.module.css'

type Data = { org: Business; rooms: Room[]; bookings: Booking[] }
type Panel =
  | { type: 'editor'; room?: Room }
  | { type: 'details'; item: Booking }
  | { type: 'reserve'; room: string; start: number }
export default function Calendar({ business, admin }: { business: string; admin: boolean }) {
  const [date, setDate] = useState(today())
  const [panel, show] = useState<Panel>()
  const [move, setMove] = useState<Booking>()
  const [notice, notify] = useState('')
  const [copied, copy] = useState(false)
  const { data, error } = useData<Data>(
    '/calendar/' + business + '?date=' + date + '&admin=' + Number(admin),
  )
  const link = '/b/' + business
  const rooms = [...(data?.rooms ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, 'ru', { numeric: true }),
  )
  const bookings = data?.bookings ?? []
  const selected = panel?.type === 'reserve' ? rooms.find((r) => r.id === panel.room) : undefined
  const days = rooms.map((room) => schedule(room, date))
  const open = Math.min(48, ...bookings.map((b) => b.start), ...days.map((day) => day?.open ?? 48))
  const close = Math.max(0, ...bookings.map((b) => b.end), ...days.map((day) => day?.close ?? 0))
  const slots = Array.from({ length: Math.max(close - open, 0) }, (_, i) => open + i)
  const ended = !!slots.length && instant(date, close - 1) <= Date.now()
  function shift(delta: number) {
    setDate(today(instant(date, 0) + delta * 86400000))
    notify('')
  }
  function done() {
    notify(move ? 'Бронь перенесена' : 'Бронь создана')
    setMove(undefined)
    show(undefined)
  }
  function cell(room: Room, start: number) {
    const day = schedule(room, date)
    const item = bookings.find((b) => b.room === room.id && b.start <= start && b.end > start)
    if (item && (!move || move.id !== item.id)) {
      if (item.start !== start) return null
      return (
        <button
          key={start}
          disabled={!admin || !!move}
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
    if (!day || start < day.open || start >= day.close)
      return (
        <span
          key={start}
          className={s.closed}
        />
      )
    const price = rub(quote(day, start, start + 1)!)
    if (instant(date, start) <= Date.now())
      return (
        <span
          key={start}
          className={s.closed}
        />
      )
    return (
      <button
        key={start}
        className={s.slot}
        aria-label={room.name + ' ' + time(start) + ' ' + price}
        onClick={() => show({ type: 'reserve', room: room.id, start })}
      >
        {time(start)}
        <br />
        {price}
      </button>
    )
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(location.origin + link)
      copy(true)
    } catch {
      prompt('Ссылка для клиентов', location.origin + link)
    }
  }
  if (error) return <p role="alert">{error.message}</p>
  return (
    <>
      <small>{admin ? 'Управление студией' : 'Аренда залов'}</small>
      <div className="row">
        <h1>{data?.org.name ?? 'Загрузка…'}</h1>
        {admin && (
          <>
            <Link
              to={link}
              target="_blank"
            >
              Страница клиента ↗
            </Link>
            <button
              className="quiet"
              onClick={share}
            >
              {copied ? 'Скопировано' : 'Копировать ссылку'}
            </button>
            <button onClick={() => show({ type: 'editor' })}>+ Зал</button>
          </>
        )}
      </div>
      <section className={s.bar}>
        <div className="row">
          <button
            className="quiet"
            aria-label="Назад"
            disabled={date <= '2000-01-02'}
            onClick={() => shift(-1)}
          >
            ‹
          </button>
          <input
            aria-label="Дата"
            type="date"
            min="2000-01-02"
            max="2099-12-30"
            value={date}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid) setDate(e.target.value)
            }}
          />
          <button
            className="quiet"
            aria-label="Вперёд"
            disabled={date >= '2099-12-30'}
            onClick={() => shift(1)}
          >
            ›
          </button>
          <button
            className="quiet"
            onClick={() => setDate(today())}
          >
            Сегодня
          </button>
        </div>
        <span>Москва · цена за 30 минут</span>
      </section>
      {move && (
        <article>
          Выберите новую дату и время для +{move.phone}{' '}
          <button
            className="quiet"
            onClick={() => setMove(undefined)}
          >
            Не переносить
          </button>
        </article>
      )}
      {notice && (
        <article role="status">
          {notice} {!admin && <Link to="/mine">Мои брони →</Link>}
        </article>
      )}
      {data && !rooms.length && (
        <article>
          {admin ? 'Добавьте первый зал и настройте его расписание.' : 'В студии пока нет залов.'}
        </article>
      )}
      {!!rooms.length && (
        <>
          {ended ? (
            <p>
              На эту дату время уже прошло.{' '}
              <button
                className="quiet"
                onClick={() => setDate(today(Date.now() + 86400000))}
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
                  {slots.map((start) => cell(room, start))}
                  {!slots.length && <span>Выходной</span>}
                </div>
              ))}
            </div>
          </div>
          <p>Зелёные ячейки свободны · сиреневые заняты · серые недоступны</p>
        </>
      )}
      {panel && (
        <Modal close={() => show(undefined)}>
          {panel.type === 'editor' && (
            <Editor
              room={panel.room}
              close={() => show(undefined)}
            />
          )}
          {panel.type === 'details' && (
            <Details
              item={panel.item}
              close={() => show(undefined)}
              move={() => {
                setMove(panel.item)
                show(undefined)
                notify('')
              }}
            />
          )}
          {panel.type === 'reserve' && selected && (
            <Reserve
              date={date}
              room={selected}
              start={panel.start}
              admin={admin}
              bookings={bookings}
              business={business}
              move={move}
              done={done}
            />
          )}
        </Modal>
      )}
    </>
  )
}
