import { useAction } from '../../api'

export default function CreateStudio() {
  const create = useAction()

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const data = Object.fromEntries(new FormData(event.currentTarget))
    create.mutate({ path: '/businesses', data })
  }

  return (
    <>
      <small>Настройка студии</small>
      <h1>Как называется ваша студия?</h1>
      <form onSubmit={submit}>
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
    </>
  )
}
