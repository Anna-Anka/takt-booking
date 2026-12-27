import { SelectField } from '@/ui/select-field'
import { time } from '@shared/time'

type Props = {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

export function TimeField({ label, value, min, max, onChange }: Props) {
  const slots = Array.from({ length: max - min + 1 }, (_, i) => min + i)

  return (
    <SelectField
      label={label}
      value={value}
      onChange={onChange}
    >
      {slots.map((slot) => (
        <option
          key={slot}
          value={slot}
        >
          {time(slot)}
        </option>
      ))}
    </SelectField>
  )
}
