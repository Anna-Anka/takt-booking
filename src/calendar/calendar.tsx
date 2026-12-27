import { CalendarNotices } from './calendar-notices'
import { Board } from './board'
import { DatePicker } from './date-picker'
import { CalendarPanel } from './panel'
import { Toolbar } from './toolbar'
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

  function addRoom() {
    show({ type: 'editor' })
  }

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
        add={addRoom}
      />
      <DatePicker
        date={date}
        setDate={changeDate}
      />

      <CalendarNotices
        move={move}
        notice={notice}
        admin={admin}
        empty={!rooms.length}
        cancelMove={cancelMove}
      />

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
