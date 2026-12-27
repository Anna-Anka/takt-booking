import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { phone } from '@shared/model'
import { useAction } from '@/api'
import { InputField } from '@/ui/input-field'

type LoginFields = {
  phone: string
  code: string
}

export function Login() {
  const [number, setNumber] = useState('')
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors },
  } = useForm<LoginFields>()

  const login = useAction()

  function submit(fields: LoginFields) {
    if (!number) {
      setNumber(phone.parse(fields.phone))

      return
    }

    login.mutate({ path: '/login', data: { phone: number, code: fields.code } })
  }

  function editNumber() {
    resetField('code')
    login.reset()
    setNumber('')
  }

  if (!number) {
    return (
      <form
        key="phone"
        onSubmit={handleSubmit(submit)}
      >
        <h2>Вход по телефону</h2>
        <InputField
          label="Телефон"
          {...register('phone', { validate: (value) => phone.safeParse(value).success })}
          type="tel"
          autoComplete="tel"
          placeholder="+7 999 000-00-00"
          required
        />
        {errors.phone && <p role="alert">Введите номер с +7 или 8 и десятью цифрами.</p>}
        <button>Получить код</button>
      </form>
    )
  }

  return (
    <form
      key="code"
      onSubmit={handleSubmit(submit)}
    >
      <h2>Подтверждение номера</h2>
      <div className="row">
        <strong>+{number}</strong>
        <button
          type="button"
          className="quiet"
          disabled={login.isPending}
          onClick={editNumber}
        >
          Изменить номер
        </button>
      </div>

      <p>
        Тестовый режим. SMS не отправляется. Введите код <strong>0000</strong>.
      </p>
      <InputField
        label="Код подтверждения"
        {...register('code')}
        autoFocus
        autoComplete="one-time-code"
        required
        inputMode="numeric"
        maxLength={4}
        pattern="[0-9]{4}"
      />

      {login.error && <p role="alert">Не удалось войти. Проверьте код и попробуйте снова.</p>}
      <button disabled={login.isPending}>Войти</button>
    </form>
  )
}
