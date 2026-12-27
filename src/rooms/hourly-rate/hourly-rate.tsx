import type { ChangeEvent } from 'react'
import { InputField } from '@/ui/input-field'
import { KOPECKS_PER_RUBLE } from '@shared/units'

type Props = {
  rate: number
  onChange: (rate: number) => void
}

export function HourlyRate({ rate, onChange }: Props) {
  function changeRate(event: ChangeEvent<HTMLInputElement>) {
    const rubles = Number(event.currentTarget.value)

    onChange(Math.round(rubles * KOPECKS_PER_RUBLE))
  }

  return (
    <InputField
      label="₽/час"
      type="number"
      min={1}
      max={100000}
      step={0.01}
      required
      value={rate / KOPECKS_PER_RUBLE || ''}
      onChange={changeRate}
    />
  )
}
