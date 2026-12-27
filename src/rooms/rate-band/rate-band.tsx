import { TimeField } from '../time-field'
import { HourlyRate } from '../hourly-rate'
import { type Day } from '@shared/model'
import { time } from '@shared/time'
import { SLOTS_PER_DAY } from '@shared/units'

type Band = Day['bands'][number]
type Props = {
  day: Day
  index: number
  change: (index: number, patch: Partial<Band>) => void
  split: (index: number) => void
  remove: (index: number) => void
}

export function RateBand({ day, index, change, split, remove }: Props) {
  const { bands, open } = day
  const band = bands[index]
  const start = bands[index - 1]?.end ?? open
  const limit = bands[index + 1]?.end ?? SLOTS_PER_DAY + 1

  function changeEnd(end: number) {
    change(index, { end })
  }

  function changeRate(rate: number) {
    change(index, { rate })
  }

  return (
    <fieldset>
      <legend>С {time(start)}</legend>
      <div className="row">
        <TimeField
          label={index === bands.length - 1 ? 'Закрытие' : 'До'}
          value={band.end}
          min={start + 1}
          max={limit - 1}
          onChange={changeEnd}
        />
        <HourlyRate
          rate={band.rate}
          onChange={changeRate}
        />
      </div>
      <div className="row">
        {band.end - start > 1 && (
          <button
            type="button"
            className="quiet"
            onClick={() => split(index)}
          >
            Разделить интервал
          </button>
        )}
        {bands.length > 1 && (
          <button
            type="button"
            className="quiet"
            onClick={() => remove(index)}
          >
            Удалить ставку
          </button>
        )}
      </div>
    </fieldset>
  )
}
