import { useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { InputField } from '@/ui/input-field'
import { KOPECKS_PER_RUBLE } from '@shared/units'

type Props = {
  rate: number
  onChange: (rate: number) => void
}

const MAX_RATE = 100_000 * KOPECKS_PER_RUBLE

function parseRate(text: string) {
  if (!/^\d{1,6}([.,]\d{0,2})?$/.test(text)) {
    return 0
  }

  return Math.round(Number(text.replace(',', '.')) * KOPECKS_PER_RUBLE)
}

export function HourlyRate({ rate, onChange }: Props) {
  const [draft, setDraft] = useState<string>()
  const formatted = rate ? String(rate / KOPECKS_PER_RUBLE).replace('.', ',') : ''
  const value = draft !== undefined && parseRate(draft) === rate ? draft : formatted

  function changeRate(event: ChangeEvent<HTMLInputElement>) {
    const text = event.currentTarget.value

    setDraft(text)
    onChange(parseRate(text))
  }

  function stepRate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return
    }

    event.preventDefault()

    const delta = event.key === 'ArrowUp' ? KOPECKS_PER_RUBLE : -KOPECKS_PER_RUBLE
    const next = rate + delta

    if (next >= KOPECKS_PER_RUBLE && next <= MAX_RATE) {
      setDraft(undefined)
      onChange(next)
    }
  }

  function finishEditing() {
    if (rate) {
      setDraft(undefined)
    }
  }

  return (
    <InputField
      label="₽/час"
      inputMode="decimal"
      required
      value={value}
      onChange={changeRate}
      onKeyDown={stepRate}
      onBlur={finishEditing}
    />
  )
}
