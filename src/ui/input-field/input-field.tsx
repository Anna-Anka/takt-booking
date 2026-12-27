import type { ComponentProps } from 'react'

type Props = ComponentProps<'input'> & {
  label: string
}

export function InputField({ label, ...input }: Props) {
  return (
    <label>
      {label}
      <input {...input} />
    </label>
  )
}
