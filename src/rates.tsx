import { time, type Day } from '../shared/model'
const slots = Array.from({ length: 49 }, (_, index) => index)
type Band = Day['bands'][number]
export default function Rates({ day, update }: { day: Day; update: (value: Day) => void }) {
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
    if (index === bands.length - 1) next[index - 1] = { ...next[index - 1], end: close }
    update({ ...day, bands: next })
  }
  return (
    <>
      <label>
        Открытие
        <select
          value={open}
          onChange={(event) => update({ ...day, open: Number(event.target.value) })}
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
        </select>
      </label>
      {bands.map((band, index) => {
        const start = bands[index - 1]?.end ?? open
        const limit = bands[index + 1]?.end ?? 49
        return (
          <fieldset key={index}>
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
                  value={band.rate / 100 || ''}
                  onChange={(event) =>
                    change(index, { rate: Math.round(Number(event.target.value) * 100) })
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
      })}
    </>
  )
}
