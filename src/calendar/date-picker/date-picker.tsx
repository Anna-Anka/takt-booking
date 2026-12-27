import type { ChangeEvent } from 'react'
import { today, instant } from '@shared/time'
import { DAY_MS, FIRST_DATE, LAST_DATE } from '@shared/units'
import s from './date-picker.module.css'

type Props = {
  date: string
  setDate: (value: string) => void
}

export function DatePicker({ date, setDate }: Props) {
  function goToToday() {
    setDate(today())
  }

  function shift(delta: number) {
    setDate(today(instant(date, 0) + delta * DAY_MS))
  }

  function change(event: ChangeEvent<HTMLInputElement>) {
    const { value, validity } = event.target

    if (value && validity.valid) {
      setDate(value)
    }
  }

  return (
    <section className={s.bar}>
      <div className="row">
        <button
          className="quiet"
          aria-label="Назад"
          disabled={date <= FIRST_DATE}
          onClick={() => shift(-1)}
        >
          ‹
        </button>
        <input
          aria-label="Дата"
          type="date"
          min={FIRST_DATE}
          max={LAST_DATE}
          value={date}
          onChange={change}
        />
        <button
          className="quiet"
          aria-label="Вперёд"
          disabled={date >= LAST_DATE}
          onClick={() => shift(1)}
        >
          ›
        </button>
        <button
          className="quiet"
          onClick={goToToday}
        >
          Сегодня
        </button>
      </div>
      <span>Москва · цена за 30 минут</span>
    </section>
  )
}
