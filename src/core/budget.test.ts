import { describe, expect, it } from 'vitest'
import { computeBudget, currentPeriod, isCounted, overspend } from './budget'
import type { Expense, Frequency, Plan } from './types'

// 2026-01-05 is a Monday. ₱700 a week is ₱100 a day.
const plan = (over: Partial<Plan> = {}): Plan => ({ startDate: '2026-01-05', allowance: 70000, frequency: 'weekly', fixedCosts: [], savingsGoal: 0, ...over })
let n = 0
const spend = (date: string, amount: number): Expense => ({ id: `e${n++}`, date, amount, category: 'Food', note: '', createdAt: n })
const active = (p: Plan, e: Expense[], today: string) => {
  const b = computeBudget(p, e, today)
  if (b.status !== 'active') throw new Error(`expected active, got ${b.status}`)
  return b
}

describe('currentPeriod', () => {
  const period = (startDate: string, frequency: Frequency, today: string) => {
    const { start, next } = currentPeriod({ startDate, frequency }, today)
    return `${start} to ${next}`
  }
  it('daily lasts one day', () => expect(period('2026-01-05', 'daily', '2026-01-08')).toBe('2026-01-08 to 2026-01-09'))
  it('weekdays makes Friday last through the weekend', () => {
    expect(period('2026-01-05', 'weekdays', '2026-01-08')).toBe('2026-01-08 to 2026-01-09')
    for (const day of ['2026-01-09', '2026-01-10', '2026-01-11']) expect(period('2026-01-05', 'weekdays', day)).toBe('2026-01-09 to 2026-01-12')
  })
  it('weekdays starting on a weekend first pays on Monday', () => expect(period('2026-01-10', 'weekdays', '2026-01-10')).toBe('2026-01-12 to 2026-01-13'))
  it('weekly turns over exactly every 7 days', () => {
    expect(period('2026-01-05', 'weekly', '2026-01-11')).toBe('2026-01-05 to 2026-01-12')
    expect(period('2026-01-05', 'weekly', '2026-01-12')).toBe('2026-01-12 to 2026-01-19')
    expect(period('2026-01-05', 'weekly', '2027-01-03')).toBe('2026-12-28 to 2027-01-04')
  })
  it('monthly clamps from the original day, not the clamped one', () => {
    expect(period('2026-01-31', 'monthly', '2026-02-27')).toBe('2026-01-31 to 2026-02-28')
    expect(period('2026-01-31', 'monthly', '2026-02-28')).toBe('2026-02-28 to 2026-03-31')
    expect(period('2026-01-31', 'monthly', '2026-03-31')).toBe('2026-03-31 to 2026-04-30')
  })
  it('is the first period before the start', () => expect(period('2026-01-05', 'weekly', '2025-12-01')).toBe('2026-01-05 to 2026-01-12'))
})

describe('computeBudget', () => {
  it('reports a missing plan', () => expect(computeBudget(null, [], '2026-01-05').status).toBe('no-plan'))

  it('takes fixed costs and savings off each allowance', () => {
    const b = active(plan({ fixedCosts: [{ id: 'a', name: 'Boarding', amount: 20000 }, { id: 'b', name: 'Fees', amount: 5000 }], savingsGoal: 10000 }), [], '2026-01-05')
    expect(b).toMatchObject({ fixedTotal: 25000, spendable: 35000, periodDays: 7, daysLeft: 7, dailyLimit: 5000, safeToday: 5000, moneyLeft: 35000, nextAllowance: '2026-01-12' })
  })
  it("keeps today's limit fixed while today's spending lowers what is safe", () => {
    const b = active(plan(), [spend('2026-01-05', 4000), spend('2026-01-06', 3000)], '2026-01-06')
    expect(b).toMatchObject({ dailyLimit: 11000, safeToday: 8000, moneyLeft: 63000, spentToday: 3000, daysLeft: 6 })
  })
  it('spending less leaves more for later, and spending more leaves less', () => {
    expect(active(plan(), [spend('2026-01-05', 0 + 1000)], '2026-01-06').dailyLimit).toBeGreaterThan(10000)
    expect(active(plan(), [spend('2026-01-05', 20000)], '2026-01-06').dailyLimit).toBeLessThan(10000)
  })
  it('counts later spending already logged for this allowance', () =>
    expect(active(plan(), [spend('2026-01-10', 7000)], '2026-01-05')).toMatchObject({ dailyLimit: 9000, moneyLeft: 63000, spentToday: 0 }))
  it('starts fresh with the next allowance', () => {
    const spent = [spend('2026-01-05', 69000), spend('2026-01-11', 5000), spend('2026-01-12', 100), spend('2026-01-19', 999)]
    expect(active(plan(), spent, '2026-01-12')).toMatchObject({ spent: 100, dailyLimit: 10000, safeToday: 9900 })
  })
  it('rounds the limit down so it can never overspend', () => {
    expect(active(plan({ allowance: 70001 }), [], '2026-01-05').dailyLimit).toBe(10000)
    expect(active(plan({ allowance: 1, savingsGoal: 2 }), [], '2026-01-05').dailyLimit).toBe(-1)
  })
  it('gives the last day everything that is left', () =>
    expect(active(plan(), [spend('2026-01-08', 40000)], '2026-01-11')).toMatchObject({ daysLeft: 1, dailyLimit: 30000 }))
  it('counts down and plans a limit before the first allowance', () =>
    expect(computeBudget(plan(), [spend('2026-01-01', 500)], '2026-01-01')).toMatchObject({ status: 'before', daysUntilStart: 4, plannedDailyLimit: 10000 }))
})

describe('overspend', () => {
  const check = (p: Plan, e: Expense[], today = '2026-01-05') => overspend(computeBudget(p, e, today))
  it('is null when on track, including exactly at the limit', () => {
    expect(check(plan(), [])).toBeNull()
    expect(check(plan(), [spend('2026-01-05', 10000)])).toBeNull()
  })
  it('reports today', () => expect(check(plan(), [spend('2026-01-05', 10001)])).toEqual({ kind: 'today', amount: 1 }))
  it('reports the allowance ahead of today', () => expect(check(plan(), [spend('2026-01-05', 70500)])).toEqual({ kind: 'allowance', amount: 500 }))
  it('reports a plan that cannot work ahead of everything', () =>
    expect(check(plan({ savingsGoal: 70001 }), [spend('2026-01-05', 5)])).toEqual({ kind: 'plan', amount: 1 }))
  it('has nothing to say without a plan', () => expect(overspend({ status: 'no-plan' })).toBeNull())
})

it('isCounted starts at the first allowance', () => {
  expect(isCounted('2026-01-04', plan())).toBe(false)
  expect(isCounted('2026-01-05', plan())).toBe(true)
  expect(isCounted('2026-01-10', plan({ startDate: '2026-01-10', frequency: 'weekdays' }))).toBe(false)
  expect(isCounted('2026-01-05', null)).toBe(false)
})
