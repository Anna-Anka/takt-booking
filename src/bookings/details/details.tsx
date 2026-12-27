import { type Booking } from '@shared/model'
import { instant, time } from '@shared/time'
import { rub } from '@shared/pricing'
import { useAction } from '@/api'

type Props = {
  item: Booking
  move?: () => void
  close?: () => void
}

export function Details({ item, move, close }: Props) {
  const action = useAction(close)
  const editable = item.status !== 'cancelled' && instant(item.date, item.start) > Date.now()
  const statuses = { created: 'Забронировано', confirmed: 'Подтверждено', cancelled: 'Отменено' }

  function cancel() {
    if (confirm('Отменить бронирование? Время снова станет доступно.')) {
      action.mutate({ path: '/cancel/' + item.id, data: { version: item.version } })
    }
  }

  return (
    <article>
      <small>{statuses[item.status]}</small>
      <h2>
        {move ? '+' + item.phone : item.company} · {item.hall}
      </h2>
      <strong>
        {item.date} · {time(item.start)}–{time(item.end)} · {rub(item.price)}
      </strong>

      {item.history.length > 0 && (
        <p>
          <strong>Администратор перенёс бронь</strong>
        </p>
      )}
      {item.history.map((note, index) => (
        <p key={index}>{note}</p>
      ))}
      {editable && (
        <div className="row">
          {move && <button onClick={move}>Перенести</button>}
          <button
            className="quiet"
            onClick={cancel}
            disabled={action.isPending}
          >
            Отменить бронь
          </button>
        </div>
      )}
      {action.error && <p role="alert">{action.error.message}</p>}
    </article>
  )
}
