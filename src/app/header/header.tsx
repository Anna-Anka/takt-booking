import { NavLink, useMatch } from 'react-router-dom'
import { useAccount, useAction } from '../../api'
import s from './header.module.css'

export default function Header() {
  const { data } = useAccount()
  const publicId = useMatch('/b/:id')?.params.id
  const logout = useAction(() => location.reload())

  return (
    <header className={s.header}>
      <nav className={s.nav}>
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
  )
}
