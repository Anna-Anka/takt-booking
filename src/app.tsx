import { NavLink, useMatch } from 'react-router-dom'
import { useAccount, useAction } from './api'
import Login from './login'
import Calendar from './calendar'
import Mine from './mine'
import s from './app.module.css'
export default function App() {
  const { data, error } = useAccount()
  const publicId = useMatch('/b/:id')?.params.id
  const mine = useMatch('/mine')
  const create = useAction()
  const logout = useAction(() => location.reload())
  function content() {
    if (error) return <p role="alert">Сервис недоступен. Обновите страницу.</p>
    if (!data) return <p>Загрузка…</p>
    if (publicId)
      return (
        <Calendar
          key={publicId}
          business={publicId}
          admin={false}
        />
      )
    if (!data.phone)
      return (
        <section className={s.welcome}>
          <small>Такт / аренда студий</small>
          <h1>{mine ? 'Мои брони' : 'Управление залами'}</h1>
          <p>Для первого входа достаточно номера телефона.</p>
          <Login />
        </section>
      )
    if (mine) return <Mine />
    if (data.business)
      return (
        <Calendar
          key="admin"
          business={data.business.id}
          admin
        />
      )
    return (
      <section className={s.welcome}>
        <small>Настройка студии</small>
        <h1>Как называется ваша студия?</h1>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            create.mutate({
              path: '/businesses',
              data: Object.fromEntries(new FormData(event.currentTarget)),
            })
          }}
        >
          <label>
            Название
            <input
              name="name"
              required
              maxLength={70}
              placeholder="Ипанема"
            />
          </label>
          {create.error && <p role="alert">{create.error.message}</p>}
          <button disabled={create.isPending}>Создать компанию</button>
        </form>
      </section>
    )
  }
  return (
    <>
      <header>
        <nav>
          <NavLink
            to="/"
            className={s.brand}
          >
            <b>◩</b> такт
          </NavLink>
          {publicId && <NavLink to={'/b/' + publicId}>Залы</NavLink>}
          {!publicId && <NavLink to="/">Студия</NavLink>}
          <NavLink to="/mine">Мои брони</NavLink>
          {data?.phone && (
            <button
              className="quiet"
              title={'+' + data.phone}
              onClick={() => logout.mutate({ path: '/logout' })}
            >
              Выйти
            </button>
          )}
        </nav>
      </header>
      <main>{content()}</main>
    </>
  )
}
