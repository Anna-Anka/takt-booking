import { InputField } from '@/ui/input-field/input-field'
import type { SubmitEvent } from 'react'
import type { Room } from '@shared/model'
import { useAction } from '@/api'
import { useSchedule, week } from '../use-schedule'
import { Rates } from '../rates/rates'
import { Discount } from '../discount/discount'

type Props = {
  room?: Room
  close: () => void
}

export function Editor({ room, close }: Props) {
  const { days, day, index, select, update, apply, toggle, invalid } = useSchedule(room)
  const action = useAction(close)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = new FormData(event.currentTarget).get('name')

    action.mutate({ path: '/rooms', data: { name, days, id: room?.id } })
  }

  return (
    <form onSubmit={submit}>
      <h2>{room ? 'Настройки зала' : 'Новый зал'}</h2>
      <InputField
        label="Название зала"
        name="name"
        defaultValue={room?.name}
        placeholder="Большой зал"
        required
        maxLength={70}
      />

      <div className="row">
        {week.map((name, i) => (
          <button
            type="button"
            className={index === i ? '' : 'quiet'}
            aria-pressed={index === i}
            key={name}
            onClick={() => select(i)}
          >
            {days[i] ? name : <s>{name}</s>}
          </button>
        ))}
      </div>

      <label className="row">
        <input
          type="checkbox"
          checked={!!day}
          onChange={toggle}
        />
        Рабочий день · {week[index]}
      </label>

      {day && (
        <>
          <Rates
            day={day}
            update={update}
          />
          <Discount
            day={day}
            update={update}
          />
          <button
            type="button"
            className="quiet"
            onClick={apply}
          >
            Применить ко всем рабочим дням
          </button>
        </>
      )}

      {invalid !== -1 && <p role="alert">{week[invalid]} · Проверьте часы, ставки и скидку</p>}
      {!days.some(Boolean) && <p role="alert">Выберите хотя бы один рабочий день</p>}
      {action.error && <p role="alert">{action.error.message}</p>}

      <button disabled={action.isPending || invalid !== -1 || !days.some(Boolean)}>
        Сохранить зал
      </button>
    </form>
  )
}
