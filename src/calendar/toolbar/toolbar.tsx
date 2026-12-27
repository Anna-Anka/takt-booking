import { useState } from 'react'
import { Link } from 'react-router-dom'

type Props = { name?: string; business: string; admin: boolean; add: () => void }

export default function Toolbar({ name, business, admin, add }: Props) {
  const [copied, copy] = useState(false)
  const link = '/b/' + business

  async function share() {
    try {
      await navigator.clipboard.writeText(location.origin + link)
      copy(true)
    } catch {
      prompt('Ссылка для клиентов', location.origin + link)
    }
  }

  return (
    <>
      {' '}
      <small>{admin ? 'Управление студией' : 'Аренда залов'}</small>
      <div className="row">
        <h1>{name ?? 'Загрузка…'}</h1>
        {admin && (
          <>
            <Link
              to={link}
              target="_blank"
            >
              Страница клиента ↗
            </Link>
            <button
              className="quiet"
              onClick={share}
            >
              {copied ? 'Скопировано' : 'Копировать ссылку'}
            </button>
            <button onClick={add}>+ Зал</button>
          </>
        )}
      </div>
    </>
  )
}
