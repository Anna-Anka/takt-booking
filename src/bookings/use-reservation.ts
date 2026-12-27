import type { SubmitEvent } from 'react'
import { useState } from 'react'
import { schedule } from '@shared/time'
import { quote } from '@shared/pricing'
import { type Room, type Booking } from '@shared/model'
import { SLOTS_PER_HOUR } from '@shared/units'
import { useAction } from '../api'

export type ReservationProps = {
  date: string
  room: Room
  start: number
  bookings: Booking[]
  admin: boolean
  business: string
  move?: Booking
  done: () => void
}

export function useReservation({
  date,
  room,
  start,
  bookings,
  business,
  move,
  done,
}: ReservationProps) {
  const action = useAction(done)
  const day = schedule(room, date)
  const taken = bookings.filter(
    (item) => item.room === room.id && (!move || item.id !== move.id) && item.end > start,
  )

  const limit = Math.min(day?.close ?? 0, ...taken.map((item) => item.start))
  const options = Array.from({ length: Math.max(0, limit - start) }, (_, i) => start + i + 1)
  const [end, setEnd] = useState(
    move ? start + move.end - move.start : Math.min(limit, start + SLOTS_PER_HOUR),
  )

  const price = quote({ day, start, end })
  const [review, setReview] = useState(price)
  const changed = review !== price

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (changed) {
      action.reset()
      setReview(price)

      return
    }

    const phone = new FormData(event.currentTarget).get('phone') ?? undefined

    action.mutate({
      path: '/book/' + business,
      data: {
        date,
        start,
        end,
        room: room.id,
        price,
        phone,
        move: move && { id: move.id, version: move.version },
      },
    })
  }

  function choose(value: number) {
    setEnd(value)
    setReview(quote({ day, start, end: value }))
    action.reset()
  }

  return {
    day,
    limit,
    end,
    options,
    price,
    choose,
    confirmation: { changed, pending: action.isPending, error: action.error?.message, submit },
  }
}
