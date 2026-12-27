import { InputField } from '@/ui/input-field'
import { useForm } from 'react-hook-form'
import { useAction } from '@/api'

type LoginFields = {
  phone: string
  code: string
}

export function Login() {
  const { register, handleSubmit } = useForm<LoginFields>()
  const login = useAction()

  function submit(data: LoginFields) {
    login.mutate({ path: '/login', data })
  }

  return (
    <form onSubmit={handleSubmit(submit)}>
      <h2>Вход по телефону</h2>
      <InputField
        label="Телефон"
        {...register('phone')}
        type="tel"
        placeholder="+7 999 000-00-00"
        required
      />
      <InputField
        label="Тестовый код · 0000"
        {...register('code')}
        required
        inputMode="numeric"
        pattern="0000"
      />
      {login.error && <p role="alert">Проверьте телефон и код 0000</p>}
      <button disabled={login.isPending}>Войти</button>
    </form>
  )
}
