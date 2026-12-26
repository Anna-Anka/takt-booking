import { z } from 'zod'

export const phone = z
  .string()
  .regex(/^\+?[\d ()-]+$/)
  .transform((value) => value.replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7'))
  .pipe(z.string().regex(/^7\d{10}$/))
export const id = z.string().uuid()
export const title = z.string().trim().min(1).max(70)
const rate = z.number().int().min(100).max(10000000)
const step = z.number().int().min(0).max(48)
const hours = z.object({
  open: step,
  close: step,
  threshold: step.min(1),
  discount: z.number().int().min(0).max(99),
})
const bands = z
  .array(z.object({ end: step, rate }))
  .min(1)
  .max(48)
export const day = hours
  .extend({ bands })
  .strict()
  .refine(
    (d) =>
      d.bands.at(-1)?.end === d.close &&
      d.bands.every((b, i) => b.end > (d.bands[i - 1]?.end ?? d.open)),
  )

// Previously saved rooms have one split, including days with the split at opening or closing.
const legacyDay = hours
  .extend({ split: step, first: rate, second: rate })
  .strict()
  .refine((d) => d.open <= d.split && d.split <= d.close)
  .transform(({ split, first, second, ...rest }) => ({
    ...rest,
    bands: [
      ...(split > rest.open ? [{ end: split, rate: first }] : []),
      ...(split < rest.close ? [{ end: rest.close, rate: second }] : []),
    ],
  }))
  .pipe(day)
export const roomInput = z.object({
  name: title,
  days: z
    .array(z.union([day, legacyDay]).nullable())
    .length(7)
    .refine((days) => days.some(Boolean)),
})
export type Day = z.infer<typeof day>
export type Room = z.infer<typeof roomInput> & { id: string }
export type Business = { id: string; name: string }
export type Slot = { room: string; start: number; end: number }
export type Booking = Slot & {
  id: string
  date: string
  phone: string
  price: number
  status: 'created' | 'confirmed' | 'cancelled'
  history: string[]
  company: string
  hall: string
  version: number
}
export const dateSchema = z
  .string()
  .date()
  .refine((value) => value >= '2000-01-01' && value < '2100-01-01')
export const reservation = z.object({
  room: id,
  date: dateSchema,
  start: step,
  end: step,
  price: z.number().int().positive(),
  phone: phone.optional(),
})
export function today(now = Date.now()) {
  return new Date(now + 3 * 3600000).toISOString().slice(0, 10)
}
export function time(value: number) {
  return String(Math.floor(value / 2)).padStart(2, '0') + (value % 2 ? ':30' : ':00')
}
export function instant(date: string, start: number) {
  return Date.parse(date + 'T00:00:00+03:00') + start * 1800000
}
export function schedule(room: Room, date: string) {
  return room.days[(new Date(date).getUTCDay() + 6) % 7]
}
export function portions(day: Day, start: number, end: number) {
  return day.bands
    .map((band, index) => ({
      start: Math.max(start, day.bands[index - 1]?.end ?? day.open),
      end: Math.min(end, band.end),
      rate: band.rate,
    }))
    .filter((part) => part.end > part.start)
}

export function quote(day: Day | null, start: number, end: number) {
  if (!day || start < day.open || end > day.close || end <= start) return null
  const units = portions(day, start, end).reduce(
    (sum, part) => sum + (part.end - part.start) * part.rate,
    0,
  )
  const percent = end - start >= day.threshold ? 100 - day.discount : 100
  return Math.round((units * percent) / 200)
}
export function rub(value: number) {
  return (value / 100).toLocaleString('ru-RU') + ' ₽'
}
