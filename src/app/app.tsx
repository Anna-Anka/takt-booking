import { Routes, Route } from 'react-router-dom'
import { Header } from './header/header'
import { AccountPage } from './account-page/account-page'
import { PublicCalendar } from '../calendar/public-calendar/public-calendar'

export function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route
            path="/"
            element={<AccountPage />}
          />
          <Route
            path="/mine"
            element={<AccountPage mine />}
          />
          <Route
            path="/b/:id"
            element={<PublicCalendar />}
          />
          <Route
            path="*"
            element={<p>Страница не найдена</p>}
          />
        </Routes>
      </main>
    </>
  )
}
