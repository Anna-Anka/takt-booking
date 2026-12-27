import s from './select-field.module.css'
import type { ChangeEvent, ReactNode } from 'react'

type Props = {
  label: string
  value: number
  onChange: (value: number) => void
  children: ReactNode
}

export function SelectField({ label, value, onChange, children }: Props) {
  function select(event: ChangeEvent<HTMLSelectElement>) {
    onChange(Number(event.currentTarget.value))
  }

  return (
    <label>
      {label}
      <span className={s.wrapper}>
        <select
          value={value}
          onChange={select}
        >
          {children}
        </select>
      </span>
    </label>
  )
}
