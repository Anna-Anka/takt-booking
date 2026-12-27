import type { Day } from './model'
import { SLOTS_PER_HOUR, KOPECKS_PER_RUBLE } from './units'

type PriceInterval = {
  day: Day
  start: number
  end: number
}

export function portions({ day, start, end }: PriceInterval) {
  return day.bands
    .map((band, index) => ({
      start: Math.max(start, day.bands[index - 1]?.end ?? day.open),
      end: Math.min(end, band.end),
      rate: band.rate,
    }))
    .filter((part) => part.end > part.start)
}

type QuoteInput = {
  day: Day | null
  start: number
  end: number
}

export function quote({ day, start, end }: QuoteInput) {
  if (!day || start < day.open || end > day.close || end <= start) {
    return null
  }

  const units = portions({ day, start, end }).reduce(
    (sum, part) => sum + (part.end - part.start) * part.rate,
    0,
  )

  const percent = end - start >= day.threshold ? 100 - day.discount : 100

  return Math.round((units * percent) / (100 * SLOTS_PER_HOUR))
}

export function rub(value: number) {
  return (value / KOPECKS_PER_RUBLE).toLocaleString('ru-RU') + ' ₽'
}
