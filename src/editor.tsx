import Rates from './rates'
import { useRef, useState } from 'react'
import { type Room, type Day, day as daySchema } from '../shared/model'
import { useAction } from './api'
const week = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const defaultDay: Day = {
  open: 18,

  close: 44,
  bands: [
    { end: 36, rate: 100000 },
    { end: 44, rate: 150000 },
  ],

  threshold: 4,
  discount: 0,
}

export default function Editor({ room, close }: { room?: Room; close: () => void }) {
  const [days, setDays] = useState<(Day | null)[]>(room?.days ?? week.map(() => defaultDay))
  const [index, select] = useState(0)
  const saved = useRef(days.slice())
  const day = days[index]
  const action = useAction(close)
  function update(value: Day | null) {
    setDays(days.map((d, i) => (i === index ? value : d)))
  }
  function apply() {
    if (day) setDays(days.map((d) => (d ? day : null)))
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = new FormData(event.currentTarget).get('name')
    action.mutate({ path: '/rooms', data: { name, days, id: room?.id } })
  }
  const invalid = days.findIndex((d) => d && !daySchema.safeParse(d).success)
  return (
    <form onSubmit={submit}>
      <h2>{room ? 'Настройки зала' : 'Новый зал'}</h2>
      <label>
        Название зала
        <input
          name="name"
          defaultValue={room?.name}
          placeholder="Большой зал"
          required
          maxLength={70}
        />
      </label>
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
          onChange={() => {
            if (day) saved.current[index] = day
            update(day ? null : (saved.current[index] ?? defaultDay))
          }}
        />
        Рабочий день · {week[index]}
      </label>
      {day && (
        <>
          <Rates
            day={day}
            update={update}
          />
          <div className="row">
            <label>
              От скольких часов
              <input
                type="number"
                min={0.5}
                step={0.5}
                max={24}
                required
                value={day.threshold / 2 || ''}
                onChange={(e) => update({ ...day, threshold: Number(e.target.value) * 2 })}
              />
            </label>
            <label>
              Скидка на всю бронь, %
              <input
                type="number"
                min="0"
                max="99"
                required
                value={day.discount}
                onChange={(e) => update({ ...day, discount: Number(e.target.value) })}
              />
            </label>
          </div>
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
