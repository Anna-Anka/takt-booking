import { useState } from 'react'
import { type Booking, type Business, type Room } from '@shared/model'
import { today } from '@shared/time'
import { useData } from '../api'

type Data = {
  org: Business
  rooms: Room[]
  bookings: Booking[]
}

export type Panel =
  | {
      type: 'editor'
      room?: Room
    }
  | {
      type: 'details'
      item: Booking
    }
  | {
      type: 'reserve'
      room: string
      start: number
    }

export type CalendarProps = {
  business: string
  admin: boolean
}

export function useCalendar({ business, admin }: CalendarProps) {
  const [date, setDate] = useState(today())
  const [panel, show] = useState<Panel>()
  const [move, setMove] = useState<Booking>()
  const [notice, notify] = useState('')
  const { data, error } = useData<Data>(
    '/calendar/' + business + '?date=' + date + '&admin=' + Number(admin),
  )

  const rooms = [...(data?.rooms ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, 'ru', { numeric: true }),
  )

  const bookings = data?.bookings ?? []

  function changeDate(next: string) {
    setDate(next)
    notify('')
  }

  function beginMove(item: Booking) {
    setMove(item)
    show(undefined)
    notify('')
  }

  function done() {
    notify(move ? 'Бронь перенесена' : 'Бронь создана')
    setMove(undefined)
    show(undefined)
  }

  return {
    org: data?.org,
    error,
    date,
    changeDate,
    rooms,
    bookings,
    move,
    beginMove,
    cancelMove: () => setMove(undefined),
    panel,
    show,
    notice,
    done,
  }
}
