import type { Room } from './model'
import { SLOT_MS, SLOTS_PER_HOUR } from './units'

const MOSCOW_OFFSET_MS = 3 * 60 * 60 * 1000

export function today(now = Date.now()) {
  return new Date(now + MOSCOW_OFFSET_MS).toISOString().slice(0, 10)
}

export function time(value: number) {
  return (
    String(Math.floor(value / SLOTS_PER_HOUR)).padStart(2, '0') +
    (value % SLOTS_PER_HOUR ? ':30' : ':00')
  )
}

export function instant(date: string, start: number) {
  return Date.parse(date + 'T00:00:00+03:00') + start * SLOT_MS
}

export function schedule(room: Room, date: string) {
  return room.days[(new Date(date).getUTCDay() + 6) % 7]
}
