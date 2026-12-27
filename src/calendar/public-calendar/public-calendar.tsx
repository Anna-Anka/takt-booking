import { useParams } from 'react-router-dom'
import Calendar from '../calendar'

export default function PublicCalendar() {
  const { id } = useParams()

  if (!id) return null

  return (
    <Calendar
      key={id}
      business={id}
      admin={false}
    />
  )
}
