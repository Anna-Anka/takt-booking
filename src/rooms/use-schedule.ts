import { useRef, useState } from 'react'
import { type Room, type Day, day as daySchema } from '@shared/model'

export const week = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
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

export function useSchedule(room?: Room) {
  const [days, setDays] = useState<(Day | null)[]>(room?.days ?? week.map(() => defaultDay))
  const [index, select] = useState(0)
  const saved = useRef(days.slice())
  const day = days[index]

  function update(value: Day | null) {
    setDays(days.map((d, i) => (i === index ? value : d)))
  }

  function apply() {
    if (day) {
      setDays(days.map((d) => (d ? day : null)))
    }
  }

  function toggle() {
    if (day) {
      saved.current[index] = day
    }

    update(day ? null : (saved.current[index] ?? defaultDay))
  }

  const invalid = days.findIndex((d) => d && !daySchema.safeParse(d).success)

  return { days, day, index, select, update, apply, toggle, invalid }
}
