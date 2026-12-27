import { useAccount } from '@/api'
import { Login } from '@/auth/login/login'
import { Calendar } from '@/calendar/calendar'
import { Mine } from '@/bookings/mine/mine'
import { CreateStudio } from '../create-studio/create-studio'
import s from './account-page.module.css'

type Props = {
  mine?: boolean
}

export function AccountPage({ mine = false }: Props) {
  const { data, error } = useAccount()

  if (error) {
    return <p role="alert">Сервис недоступен. Обновите страницу.</p>
  }

  if (!data) {
    return <p>Загрузка…</p>
  }

  if (!data.phone) {
    return (
      <section className={s.welcome}>
        <small>Такт / аренда студий</small>
        <h1>{mine ? 'Мои брони' : 'Управление залами'}</h1>
        <p>Для первого входа достаточно номера телефона.</p>
        <Login />
      </section>
    )
  }

  if (mine) {
    return <Mine />
  }

  if (data.business) {
    return (
      <Calendar
        key="admin"
        business={data.business.id}
        admin
      />
    )
  }

  return (
    <section className={s.welcome}>
      <CreateStudio />
    </section>
  )
}
