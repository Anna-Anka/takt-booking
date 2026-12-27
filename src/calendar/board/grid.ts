import { type Booking, type Room } from '@shared/model'
import { schedule, instant } from '@shared/time'
import { SLOTS_PER_DAY } from '@shared/units'

function occupiedSlots(bookings: Booking[], move?: Booking) {
  const byRoom = new Map<string, Map<number, Booking>>()

  for (const item of bookings) {
    if (move && move.id === item.id) {
      continue
    }

    const slots = byRoom.get(item.room) ?? new Map<number, Booking>()

    for (let i = item.start; i < item.end; i++) {
      slots.set(i, item)
    }

    byRoom.set(item.room, slots)
  }

  return byRoom
}

type GridInput = {
  rooms: Room[]
  bookings: Booking[]
  date: string
  move?: Booking
}

export function buildGrid({ rooms, bookings, date, move }: GridInput) {
  const occupied = occupiedSlots(bookings, move)

  const days = rooms.map((room) => schedule(room, date))
  const open = Math.min(
    SLOTS_PER_DAY,
    ...bookings.map((b) => b.start),
    ...days.map((day) => day?.open ?? SLOTS_PER_DAY),
  )

  const close = Math.max(0, ...bookings.map((b) => b.end), ...days.map((day) => day?.close ?? 0))
  const slots = Array.from({ length: Math.max(close - open, 0) }, (_, i) => open + i)
  const ended = !!slots.length && instant(date, close - 1) <= Date.now()

  return { occupied, slots, ended }
}
