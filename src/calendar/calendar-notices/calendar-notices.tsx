import { Link } from 'react-router-dom'
import type { Booking } from '@shared/model'

type Props = {
  move?: Booking
  notice: string
  admin: boolean
  empty: boolean
  cancelMove: () => void
}

export function CalendarNotices({ move, notice, admin, empty, cancelMove }: Props) {
  return (
    <>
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

      {empty && (
        <article>
          {admin ? 'Добавьте первый зал и настройте его расписание.' : 'В студии пока нет залов.'}
        </article>
      )}
    </>
  )
}
