import type { ChangeEvent } from 'react'
import { InputField } from '@/ui/input-field'
import type { Day } from '@shared/model'
import { SLOTS_PER_HOUR } from '@shared/units'

type Props = {
  day: Day
  update: (day: Day) => void
}

export function Discount({ day, update }: Props) {
  function changeThreshold(event: ChangeEvent<HTMLInputElement>) {
    const hours = Number(event.currentTarget.value)

    update({ ...day, threshold: hours * SLOTS_PER_HOUR })
  }

  function changeDiscount(event: ChangeEvent<HTMLInputElement>) {
    const discount = Number(event.currentTarget.value)

    update({ ...day, discount })
  }

  return (
    <div className="row">
      <InputField
        label="От скольких часов"
        type="number"
        min={0.5}
        step={0.5}
        max={24}
        required
        value={day.threshold / SLOTS_PER_HOUR || ''}
        onChange={changeThreshold}
      />
      <InputField
        label="Скидка на всю бронь, %"
        type="number"
        min="0"
        max="99"
        required
        value={day.discount}
        onChange={changeDiscount}
      />
    </div>
  )
}
