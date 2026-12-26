import { useEffect, useRef, type ReactNode } from 'react'
export default function Modal({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label="Детали"
    >
      <button
        className="quiet close"
        onClick={close}
        aria-label="Закрыть"
      >
        ×
      </button>
      {children}
    </dialog>
  )
}
