import { describe, expect, it } from 'vitest'
import { addDays, addMonthsClamped, isWeekday, daysBetween, formatDay, isValidDate, toLocalDate } from './dates'

it('really runs in the timezone under test', () => {
  const offset = new Date(2026, 0, 15).getTimezoneOffset()
  expect(offset).toBe(process.env.EXPECTED_TZ === 'Asia/Manila' ? -480 : 480)
})

describe('toLocalDate', () => {
  it('uses the local calendar day just after and just before midnight', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 0, 0, 1))).toBe('2026-01-05')
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05')
  })
})

describe('isValidDate', () => {
  it.each(['2026-01-01', '2028-02-29', '2026-12-31'])('accepts %s', (d) => expect(isValidDate(d)).toBe(true))
  it.each(['2026-02-29', '2026-13-01', '2026-00-10', '2026-04-31', '2026-1-1', '26-01-01', '2026-01-01T00:00', '1999-12-31', '2101-01-01', '', null, 20260101])(
    'rejects %j', (d) => expect(isValidDate(d)).toBe(false))
})

describe('day arithmetic', () => {
  it('crosses month, leap day and daylight-saving changes without shifting', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31)
    expect(daysBetween('2026-04-01', '2026-03-01')).toBe(-31)
  })
  it('clamps months to their last day', () => {
    expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonthsClamped('2026-01-31', 2)).toBe('2026-03-31')
    expect(addMonthsClamped('2026-11-30', 3)).toBe('2027-02-28')
  })
})

it('knows weekdays from weekends', () => {
  const week = Array.from({ length: 7 }, (_, i) => isWeekday(addDays('2026-01-05', i)))
  expect(week).toEqual([true, true, true, true, true, false, false])
})

it('formats a day without shifting it', () => {
  expect(formatDay('2026-01-05')).toBe('Monday, January 5')
  expect(formatDay('2026-01-05', 'short')).toBe('Jan 5, 2026')
})
