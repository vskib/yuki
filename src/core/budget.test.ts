import { describe, expect, it } from 'vitest'
import { computeBudget, countPayments, isCounted, overspend } from './budget'
import type { Expense, Frequency, Plan } from './types'

const plan = (over: Partial<Plan> = {}): Plan => ({
  startDate: '2026-01-05', endDate: '2026-01-14', allowance: 10000, frequency: 'daily',
  fixedCosts: [], savingsGoal: 0, ...over,
})
let n = 0
const spend = (date: string, amount: number): Expense =>
  ({ id: `e${n++}`, date, amount, category: 'Food', note: '', createdAt: n })
const active = (p: Plan, e: Expense[], today: string) => {
  const b = computeBudget(p, e, today)
  if (b.status !== 'active') throw new Error(`expected active, got ${b.status}`)
  return b
}

describe('countPayments', () => {
  const count = (startDate: string, endDate: string, frequency: Frequency) => countPayments({ startDate, endDate, frequency })
  it('daily counts both ends', () => {
    expect(count('2026-01-05', '2026-01-14', 'daily')).toBe(10)
    expect(count('2026-01-05', '2026-01-05', 'daily')).toBe(1)
  })
  it('weekdays skips Saturday and Sunday', () => expect(count('2026-01-05', '2026-01-18', 'weekdays')).toBe(10))
  it('weekly pays on the start date and every 7 days', () => {
    expect(count('2026-01-05', '2026-01-11', 'weekly')).toBe(1)
    expect(count('2026-01-05', '2026-01-12', 'weekly')).toBe(2)
  })
  it('monthly pays on the start day', () => {
    expect(count('2026-01-15', '2026-02-14', 'monthly')).toBe(1)
    expect(count('2026-01-15', '2026-02-15', 'monthly')).toBe(2)
  })
  it('monthly clamps from the original day, not the clamped one', () => {
    expect(count('2026-01-31', '2026-02-28', 'monthly')).toBe(2)
    expect(count('2026-01-31', '2026-03-30', 'monthly')).toBe(2)
    expect(count('2026-01-31', '2026-03-31', 'monthly')).toBe(3)
  })
})

describe('computeBudget', () => {
  it('reports a missing plan', () => expect(computeBudget(null, [], '2026-01-05').status).toBe('no-plan'))

  it('takes fixed costs and savings off the total', () => {
    const b = active(plan({ fixedCosts: [{ id: 'a', name: 'Boarding', amount: 30000 }, { id: 'b', name: 'Fees', amount: 5000 }], savingsGoal: 15000 }), [], '2026-01-05')
    expect(b).toMatchObject({ payments: 10, total: 100000, fixedTotal: 35000, spendable: 50000, daysLeft: 10, dailyLimit: 5000, safeToday: 5000, moneyLeft: 50000 })
  })
  it("keeps today's limit fixed while today's spending lowers what is safe", () => {
    const b = active(plan(), [spend('2026-01-05', 5000), spend('2026-01-06', 3000)], '2026-01-06')
    expect(b.dailyLimit).toBe(Math.floor(95000 / 9))
    expect(b.safeToday).toBe(b.dailyLimit - 3000)
    expect(b.moneyLeft).toBe(92000)
  })
  it('counts future-dated spending inside the semester', () => {
    const b = active(plan(), [spend('2026-01-10', 10000)], '2026-01-05')
    expect(b).toMatchObject({ dailyLimit: 9000, moneyLeft: 90000, spentToday: 0 })
  })
  it('ignores spending outside the semester but includes both boundary days', () => {
    const b = active(plan(), [spend('2026-01-04', 999), spend('2026-01-15', 999), spend('2026-01-05', 100), spend('2026-01-14', 200)], '2026-01-07')
    expect(b.spent).toBe(300)
  })
  it('rounds the limit down so it can never overspend', () => {
    expect(active(plan({ allowance: 10001, endDate: '2026-01-07', savingsGoal: 1 }), [], '2026-01-05').dailyLimit).toBe(10000)
    expect(active(plan({ allowance: 1, endDate: '2026-01-07', savingsGoal: 4 }), [], '2026-01-05').dailyLimit).toBe(-1)
  })
  it('gives the last day everything that is left', () =>
    expect(active(plan(), [spend('2026-01-08', 40000)], '2026-01-14')).toMatchObject({ daysLeft: 1, dailyLimit: 60000 }))

  it('counts down and plans a limit before the start', () => {
    expect(computeBudget(plan(), [spend('2026-01-01', 500)], '2026-01-01')).toMatchObject({ status: 'before', daysUntilStart: 4, plannedDailyLimit: 10000 })
    expect(computeBudget(plan(), [], '2026-01-04')).toMatchObject({ status: 'before', daysUntilStart: 1 })
  })
  it('shows a final result after the end', () => {
    expect(computeBudget(plan(), [spend('2026-01-08', 40000)], '2026-01-15')).toMatchObject({ status: 'ended', moneyLeft: 60000 })
    expect(computeBudget(plan(), [], '2026-01-14').status).toBe('active')
  })
})

describe('overspend', () => {
  const check = (p: Plan, e: Expense[], today = '2026-01-05') => overspend(computeBudget(p, e, today))
  it('is null when on track, including exactly at the limit', () => {
    expect(check(plan(), [])).toBeNull()
    expect(check(plan(), [spend('2026-01-05', 10000)])).toBeNull()
  })
  it('reports today', () => expect(check(plan(), [spend('2026-01-05', 10001)])).toEqual({ kind: 'today', amount: 1 }))
  it('reports the semester ahead of today', () => expect(check(plan(), [spend('2026-01-05', 100500)])).toEqual({ kind: 'semester', amount: 500 }))
  it('reports a plan that cannot work ahead of everything', () =>
    expect(check(plan({ savingsGoal: 100001 }), [spend('2026-01-05', 5)])).toEqual({ kind: 'plan', amount: 1 }))
  it('has nothing to say without a plan', () => expect(overspend({ status: 'no-plan' })).toBeNull())
})

it('isCounted follows the semester boundaries', () => {
  expect(isCounted('2026-01-05', plan())).toBe(true)
  expect(isCounted('2026-01-15', plan())).toBe(false)
  expect(isCounted('2026-01-05', null)).toBe(false)
})
