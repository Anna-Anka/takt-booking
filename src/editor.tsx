import { useRef, useState } from 'react'
import { type Room, type Day, time } from '../shared/model'
import { useAction } from './api'
const week = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const defaultDay: Day = {
  open: 18,
  split: 36,
  close: 44,
  first: 100000,
  second: 150000,
  threshold: 4,
  discount: 0,
}
const slots = Array.from({ length: 49 }, (_, index) => index)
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
  const invalid = days.findIndex(
    (d) => d && (d.open >= d.close || d.open > d.split || d.split > d.close),
  )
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
          <div className="row">
            {(['open', 'split', 'close'] as const).map((field, i) => (
              <label key={field}>
                {['Открытие', 'Смена тарифа', 'Закрытие'][i]}
                <select
                  value={day[field]}
                  onChange={(e) => update({ ...day, [field]: Number(e.target.value) })}
                >
                  {slots.map((value) => (
                    <option
                      key={value}
                      value={value}
                    >
                      {time(value)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="row">
            {(['first', 'second'] as const).map((field, i) => (
              <label key={field}>
                {i ? 'После' : 'До'} {time(day.split)} · ₽/час
                <input
                  type="number"
                  min={1}
                  max={100000}
                  step={0.01}
                  required
                  value={day[field] / 100 || ''}
                  onChange={(e) =>
                    update({ ...day, [field]: Math.round(Number(e.target.value) * 100) })
                  }
                />
              </label>
            ))}
          </div>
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
      {invalid !== -1 && (
        <p role="alert">{week[invalid]} · Проверьте порядок открытия, смены тарифа и закрытия</p>
      )}
      {!days.some(Boolean) && <p role="alert">Выберите хотя бы один рабочий день</p>}
      {action.error && <p role="alert">{action.error.message}</p>}
      <button disabled={action.isPending || invalid !== -1 || !days.some(Boolean)}>
        Сохранить зал
      </button>
    </form>
  )
}
