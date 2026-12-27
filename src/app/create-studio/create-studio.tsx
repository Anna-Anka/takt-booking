import { InputField } from '@/ui/input-field/input-field'
import type { SubmitEvent } from 'react'
import { useAction } from '@/api'

export function CreateStudio() {
  const create = useAction()

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const data = Object.fromEntries(new FormData(event.currentTarget))
    create.mutate({ path: '/businesses', data })
  }

  return (
    <>
      <small>Настройка студии</small>
      <h1>Как называется ваша студия?</h1>
      <form onSubmit={submit}>
        <InputField
          label="Название"
          name="name"
          required
          maxLength={70}
          placeholder="Ипанема"
        />
        {create.error && <p role="alert">{create.error.message}</p>}
        <button disabled={create.isPending}>Создать компанию</button>
      </form>
    </>
  )
}
