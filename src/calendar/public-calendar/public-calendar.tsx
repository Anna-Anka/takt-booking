import { useParams } from 'react-router-dom'
import { Calendar } from '../calendar'

export function PublicCalendar() {
  const { id } = useParams()

  if (!id) {
    return null
  }

  return (
    <Calendar
      key={id}
      business={id}
      admin={false}
    />
  )
}
