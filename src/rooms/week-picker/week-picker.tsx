import s from './week-picker.module.css'
import type { Room } from '@shared/model'
import { week } from '../use-schedule'

type Props = {
  days: Room['days']
  index: number
  select: (index: number) => void
  toggle: () => void
}

export function WeekPicker({ days, index, select, toggle }: Props) {
  return (
    <>
      <div className={s.week}>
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
          checked={!!days[index]}
          onChange={toggle}
        />
        Рабочий день · {week[index]}
      </label>
    </>
  )
}
