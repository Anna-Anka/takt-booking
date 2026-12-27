import { useForm } from 'react-hook-form'
import { useAction } from '../../api'

export default function Login() {
  const { register, handleSubmit } = useForm<{ phone: string; code: string }>()
  const login = useAction()

  return (
    <form onSubmit={handleSubmit((data) => login.mutate({ path: '/login', data }))}>
      <h2>Вход по телефону</h2>
      <label>
        Телефон
        <input
          {...register('phone')}
          type="tel"
          placeholder="+7 999 000-00-00"
          required
        />
      </label>
      <label>
        Тестовый код · 0000
        <input
          {...register('code')}
          required
          inputMode="numeric"
          pattern="0000"
        />
      </label>
      {login.error && <p role="alert">Проверьте телефон и код 0000</p>}
      <button disabled={login.isPending}>Войти</button>
    </form>
  )
}
