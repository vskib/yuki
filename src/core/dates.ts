/**
 * Calendar days are YYYY-MM-DD text. Arithmetic uses whole UTC day numbers, so neither the
 * phone's timezone nor daylight saving can shift a date.
 */
const DAY_MS = 86_400_000
const pad = (n: number, width = 2) => String(n).padStart(width, '0')

const parts = (date: string) => date.split('-').map(Number) as [number, number, number]

const toDayNumber = (date: string): number => {
  const [y, m, d] = parts(date)
  return Date.UTC(y, m - 1, d) / DAY_MS
}

const fromDayNumber = (day: number): string => {
  const d = new Date(day * DAY_MS)
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** The calendar day the phone's clock shows. */
export const toLocalDate = (now: Date): string =>
  `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  if (value < '2000-01-01' || value > '2100-12-31') return false
  return fromDayNumber(toDayNumber(value)) === value
}

export const addDays = (date: string, days: number): string => fromDayNumber(toDayNumber(date) + days)

/** Days from `from` to `to`; 0 when equal, negative when `to` is earlier. */
export const daysBetween = (from: string, to: string): number => toDayNumber(to) - toDayNumber(from)

/** Same day of the month `months` later, or that month's last day when it is shorter. */
export function addMonthsClamped(date: string, months: number): string {
  const [y, m, d] = parts(date)
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return fromDayNumber(Date.UTC(y, m - 1 + months, Math.min(d, lastDay)) / DAY_MS)
}

export function isWeekday(date: string): boolean {
  const day = new Date(toDayNumber(date) * DAY_MS).getUTCDay()
  return day !== 0 && day !== 6
}

const LONG = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' })
const SHORT = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })

export const formatDay = (date: string, style: 'long' | 'short' = 'long'): string =>
  (style === 'long' ? LONG : SHORT).format(toDayNumber(date) * DAY_MS)
