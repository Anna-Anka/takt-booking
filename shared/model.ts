import { SLOTS_PER_DAY, FIRST_DATE, LAST_DATE } from './units'
import { z } from 'zod'

export const phone = z
  .string()
  .regex(/^\+?[\d ()-]+$/)
  .transform((value) => value.replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7'))
  .pipe(z.string().regex(/^7\d{10}$/))

export const id = z.string().uuid()

export const title = z.string().trim().min(1).max(70)

const rate = z.number().int().min(100).max(10000000)
const step = z.number().int().min(0).max(SLOTS_PER_DAY)

const hours = z.object({
  open: step,
  close: step,
  threshold: step.min(1),
  discount: z.number().int().min(0).max(99),
})

const bands = z
  .array(z.object({ end: step, rate }))
  .min(1)
  .max(SLOTS_PER_DAY)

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

export type Room = z.infer<typeof roomInput> & {
  id: string
}

export type Business = {
  id: string
  name: string
}

export type Slot = {
  room: string
  start: number
  end: number
}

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
  .refine((value) => value >= FIRST_DATE && value <= LAST_DATE)

export const reservation = z.object({
  room: id,
  date: dateSchema,
  start: step,
  end: step,
  price: z.number().int().positive(),
  phone: phone.optional(),
})
