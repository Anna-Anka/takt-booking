import { TimeField } from '../time-field'
import { RateBand } from '../rate-band'
import { type Day } from '@shared/model'

type Band = Day['bands'][number]

type Props = {
  day: Day
  update: (value: Day) => void
}

export function Rates({ day, update }: Props) {
  const { bands, open, close } = day

  function changeOpening(open: number) {
    update({ ...day, open })
  }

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
      <TimeField
        label="Открытие"
        value={open}
        min={0}
        max={bands[0].end - 1}
        onChange={changeOpening}
      />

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
