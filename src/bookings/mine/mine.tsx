import { useData } from '../../api'
import { type Booking } from '../../../shared/model'
import { instant } from '../../../shared/time'
import Details from '../details/details'

export default function Mine() {
  const { data, error } = useData<Booking[]>('/mine')

  if (error) return <p role="alert">{error.message}</p>
  if (!data) return <p>Загрузка…</p>

  const upcoming = data
    .filter((b) => b.status !== 'cancelled' && instant(b.date, b.end) > Date.now())
    .reverse()

  const past = data.filter((b) => !upcoming.includes(b))

  return (
    <>
      <h1>Мои брони</h1>
      <p>Время московское · +03</p>
      {!upcoming.length && <p>Предстоящих бронирований нет. Выберите время по ссылке студии.</p>}
      {upcoming.map((item) => (
        <Details
          key={item.id}
          item={item}
        />
      ))}
      {!!past.length && <h2>История</h2>}
      {past.map((item) => (
        <Details
          key={item.id}
          item={item}
        />
      ))}
    </>
  )
}
