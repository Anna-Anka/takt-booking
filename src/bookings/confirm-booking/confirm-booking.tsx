import type { SubmitEventHandler } from 'react'
import { useAccount } from '@/api'
import { Login } from '@/auth/login/login'
import { InputField } from '@/ui/input-field/input-field'

type Props = {
  admin: boolean
  moving: boolean
  changed: boolean
  pending: boolean
  error?: string
  submit: SubmitEventHandler<HTMLFormElement>
}

export function ConfirmBooking({ admin, moving, changed, pending, error, submit }: Props) {
  const { data } = useAccount()

  if (!data?.phone) {
    return <Login />
  }

  const label = moving ? 'Подтвердить перенос' : 'Забронировать'

  return (
    <form onSubmit={submit}>
      {admin && !moving && (
        <InputField
          label="Телефон клиента"
          name="phone"
          type="tel"
          placeholder="+7 999 000-00-00"
          required
        />
      )}
      {!admin && <p>Ваш телефон · +{data.phone}</p>}

      {changed && <p role="alert">Стоимость изменилась. Проверьте новую сумму.</p>}
      {error && <p role="alert">{error}</p>}

      <button disabled={pending}>{changed ? 'Принять новую цену' : label}</button>
    </form>
  )
}
