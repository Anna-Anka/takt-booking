import { type Day } from '../../../shared/model'
import { time } from '../../../shared/time'
import { KOPECKS_PER_RUBLE, SLOTS_PER_DAY } from '../../../shared/units'

type Band = Day['bands'][number]
type Props = {
  day: Day
  index: number
  change: (index: number, patch: Partial<Band>) => void
  split: (index: number) => void
  remove: (index: number) => void
}

export default function RateBand({ day, index, change, split, remove }: Props) {
  const { bands, open } = day
  const band = bands[index]
  const slots = Array.from({ length: SLOTS_PER_DAY + 1 }, (_, i) => i)
  const start = bands[index - 1]?.end ?? open
  const limit = bands[index + 1]?.end ?? SLOTS_PER_DAY + 1

  return (
    <fieldset>
      <legend>С {time(start)}</legend>
      <div className="row">
        <label>
          {index === bands.length - 1 ? 'Закрытие' : 'До'}
          <select
            value={band.end}
            onChange={(event) => change(index, { end: Number(event.target.value) })}
          >
            {slots
              .filter((value) => value > start && value < limit)
              .map((value) => (
                <option
                  key={value}
                  value={value}
                >
                  {time(value)}
                </option>
              ))}
          </select>
        </label>
        <label>
          ₽/час
          <input
            type="number"
            min={1}
            max={100000}
            step={0.01}
            required
            value={band.rate / KOPECKS_PER_RUBLE || ''}
            onChange={(event) =>
              change(index, { rate: Math.round(Number(event.target.value) * KOPECKS_PER_RUBLE) })
            }
          />
        </label>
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
