import s from './modal.module.css'
import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  close: () => void
  children: ReactNode
}

export function Modal({ close, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      className={s.modal}
      ref={ref}
      onCancel={close}
      aria-label="Детали"
    >
      <button
        className={'quiet ' + s.close}
        onClick={close}
        aria-label="Закрыть"
      >
        ×
      </button>
      {children}
    </dialog>
  )
}
