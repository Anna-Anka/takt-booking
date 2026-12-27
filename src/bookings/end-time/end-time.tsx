import type { Day } from '@shared/model'
import { time } from '@shared/time'
import { quote, rub } from '@shared/pricing'
import { SLOTS_PER_HOUR } from '@shared/units'
import { SelectField } from '@/ui/select-field'

type Props = {
  day: Day
  start: number
  end: number
  options: number[]
  choose: (end: number) => void
}

export function EndTime({ day, start, end, options, choose }: Props) {
  return (
    <SelectField
      label="Окончание"
      value={end}
      onChange={choose}
    >
      {!options.includes(end) && <option value={end}>Выберите время</option>}
      {options.map((value) => (
        <option
          key={value}
          value={value}
        >
          {time(value)} · {(value - start) / SLOTS_PER_HOUR} ч ·{' '}
          {rub(quote({ day, start, end: value })!)}
        </option>
      ))}
    </SelectField>
  )
}
