import { InputField } from '@/ui/input-field/input-field'
import type { Day } from '@shared/model'
import { SLOTS_PER_HOUR } from '@shared/units'

type Props = {
  day: Day
  update: (day: Day) => void
}

export function Discount({ day, update }: Props) {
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
        onChange={(e) => update({ ...day, threshold: Number(e.target.value) * SLOTS_PER_HOUR })}
      />
      <InputField
        label="Скидка на всю бронь, %"
        type="number"
        min="0"
        max="99"
        required
        value={day.discount}
        onChange={(e) => update({ ...day, discount: Number(e.target.value) })}
      />
    </div>
  )
}
