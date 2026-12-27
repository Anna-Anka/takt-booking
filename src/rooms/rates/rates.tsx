import { SelectField } from '@/ui/select-field/select-field'
import { RateBand } from '../rate-band/rate-band'
import { SLOTS_PER_DAY } from '@shared/units'
import { time } from '@shared/time'
import { type Day } from '@shared/model'

const slots = Array.from({ length: SLOTS_PER_DAY + 1 }, (_, index) => index)

type Band = Day['bands'][number]

type Props = {
  day: Day
  update: (value: Day) => void
}

export function Rates({ day, update }: Props) {
  const { bands, open, close } = day

  function change(index: number, patch: Partial<Band>) {
    const next = bands.map((band, i) => (i === index ? { ...band, ...patch } : band))
    update({ ...day, bands: next, close: next.at(-1)!.end })
  }

  function split(index: number) {
    const start = bands[index - 1]?.end ?? open
    const band = bands[index]
    const next = bands.slice()
    next.splice(index, 0, { ...band, end: Math.floor((start + band.end) / 2) })
    update({ ...day, bands: next })
  }

  function remove(index: number) {
    const next = bands.filter((_, i) => i !== index)

    if (index === bands.length - 1) {
      next[index - 1] = { ...next[index - 1], end: close }
    }

    update({ ...day, bands: next })
  }

  return (
    <>
      <SelectField
        label="Открытие"
        value={open}
        onChange={(value) => update({ ...day, open: value })}
      >
        {slots
          .filter((value) => value < bands[0].end)
          .map((value) => (
            <option
              key={value}
              value={value}
            >
              {time(value)}
            </option>
          ))}
      </SelectField>

      {bands.map((_, index) => (
        <RateBand
          key={index}
          index={index}
          day={day}
          change={change}
          remove={remove}
          split={split}
        />
      ))}
    </>
  )
}
