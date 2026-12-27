import { Link } from 'react-router-dom'
import { Board } from './board/board'
import { DatePicker } from './date-picker/date-picker'
import { CalendarPanel } from './panel/panel'
import { Toolbar } from './toolbar/toolbar'
import { useCalendar, type CalendarProps } from './use-calendar'

export function Calendar({ business, admin }: CalendarProps) {
  const {
    org,
    error,
    date,
    changeDate,
    rooms,
    bookings,
    move,
    beginMove,
    cancelMove,
    panel,
    show,
    notice,
    done,
  } = useCalendar({ business, admin })

  if (error) {
    return <p role="alert">{error.message}</p>
  }

  if (!org) {
    return <p>Загрузка…</p>
  }

  return (
    <>
      <Toolbar
        name={org.name}
        business={business}
        admin={admin}
        add={() => show({ type: 'editor' })}
      />
      <DatePicker
        date={date}
        setDate={changeDate}
      />

      {move && (
        <article>
          Выберите новую дату и время для +{move.phone}{' '}
          <button
            className="quiet"
            onClick={cancelMove}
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

      {!rooms.length && (
        <article>
          {admin ? 'Добавьте первый зал и настройте его расписание.' : 'В студии пока нет залов.'}
        </article>
      )}

      {!!rooms.length && (
        <Board
          rooms={rooms}
          bookings={bookings}
          date={date}
          admin={admin}
          move={move}
          show={show}
          setDate={changeDate}
        />
      )}

      {panel && (
        <CalendarPanel
          panel={panel}
          close={() => show(undefined)}
          rooms={rooms}
          date={date}
          bookings={bookings}
          admin={admin}
          business={business}
          move={move}
          beginMove={beginMove}
          done={done}
        />
      )}
    </>
  )
}
