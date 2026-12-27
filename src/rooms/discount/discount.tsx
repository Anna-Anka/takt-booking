import type { Day } from '../../../shared/model'
import { SLOTS_PER_HOUR } from '../../../shared/units'

export default function Discount({ day, update }: { day: Day; update: (day: Day) => void }) {
  return (
    <div className="row">
      <label>
        От скольких часов
        <input
          type="number"
          min={0.5}
          step={0.5}
          max={24}
          required
          value={day.threshold / SLOTS_PER_HOUR || ''}
          onChange={(e) => update({ ...day, threshold: Number(e.target.value) * SLOTS_PER_HOUR })}
        />
      </label>
      <label>
        Скидка на всю бронь, %
        <input
          type="number"
          min="0"
          max="99"
          required
          value={day.discount}
          onChange={(e) => update({ ...day, discount: Number(e.target.value) })}
        />
      </label>
    </div>
  )
}
