import { it, expect } from 'vitest'
import { day, roomInput } from '@shared/model'
import { quote } from '@shared/pricing'

const plan = {
  open: 0,
  close: 48,
  bands: [
    { end: 12, rate: 101 },
    { end: 24, rate: 203 },
    { end: 36, rate: 307 },
    { end: 48, rate: 419 },
  ],
  threshold: 6,
  discount: 15,
}

it('сверяет все интервалы суток с независимым расчётом по получасам', () => {
  const prices = [101, 203, 307, 419]

  for (let start = 0; start < 48; start++) {
    for (let end = start + 1; end <= 48; end++) {
      let total = 0

      for (let slot = start; slot < end; slot++) {
        total += prices[Math.floor(slot / 12)]
      }

      const expected = Math.floor((total * (end - start >= 6 ? 85 : 100) + 100) / 200)

      expect(quote({ day: plan, start, end })).toBe(expected)
    }
  }
})

it('поддерживает 48 ставок и округляет один раз в конце', () => {
  const bands = Array.from({ length: 48 }, (_, index) => ({ end: index + 1, rate: 101 }))
  const grid = day.parse({ ...plan, bands, discount: 0 })

  expect(quote({ day: grid, start: 0, end: 48 })).toBe(2424)
  expect(quote({ day: grid, start: 47, end: 48 })).toBe(51)
  expect(quote({ day: grid, start: 14, end: 14 })).toBeNull()
  expect(quote({ day: grid, start: 0, end: 49 })).toBeNull()
  expect(quote({ day: null, start: 0, end: 1 })).toBeNull()
})

it('читает прежние настройки с границей при открытии или закрытии', () => {
  const legacy = { open: 18, close: 44, first: 80000, second: 120000, threshold: 4, discount: 0 }
  const room = roomInput.parse({
    name: 'Зал',
    days: [{ ...legacy, split: 18 }, { ...legacy, split: 44 }, null, null, null, null, null],
  })

  expect(quote({ day: room.days[0], start: 18, end: 20 })).toBe(120000)
  expect(quote({ day: room.days[1], start: 18, end: 20 })).toBe(80000)
})
