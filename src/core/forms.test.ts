import { describe, expect, it } from 'vitest'
import { validateExpense, validatePlan } from './forms'

const expense = { date: '2026-01-05', amount: '45.50', category: 'Food', note: '  lunch ' }
const plan = {
  startDate: '2026-01-05', endDate: '2026-05-29', allowance: '1,500', frequency: 'weekly',
  fixedCosts: [{ id: 'a', name: ' Boarding ', amount: '8000' }], savingsGoal: '',
}

describe('validateExpense', () => {
  it('returns clean values', () =>
    expect(validateExpense(expense)).toEqual({ ok: true, value: { date: '2026-01-05', amount: 4550, category: 'Food', note: 'lunch' } }))
  it.each([
    ['amount', { amount: '0' }], ['amount', { amount: 'x' }], ['date', { date: '' }], ['date', { date: '2026-02-30' }],
    ['category', { category: '' }], ['category', { category: 'toString' }], ['note', { note: 'x'.repeat(201) }],
  ])('flags a bad %s in %j', (field, over) => {
    const r = validateExpense({ ...expense, ...over })
    expect(r.ok ? [] : Object.keys(r.errors)).toEqual([field])
  })
})

describe('validatePlan', () => {
  it('returns clean values and treats an empty savings goal as zero', () =>
    expect(validatePlan(plan)).toEqual({ ok: true, value: {
      startDate: '2026-01-05', endDate: '2026-05-29', allowance: 150000, frequency: 'weekly',
      fixedCosts: [{ id: 'a', name: 'Boarding', amount: 800000 }], savingsGoal: 0 } }))
  it.each([
    ['endDate', { endDate: '2026-01-04' }], ['endDate', { endDate: '2029-01-05' }], ['startDate', { startDate: '' }],
    ['allowance', { allowance: '0' }], ['frequency', { frequency: 'yearly' }], ['savingsGoal', { savingsGoal: '-1' }],
    ['fixed.a.name', { fixedCosts: [{ id: 'a', name: ' ', amount: '5' }] }],
    ['fixed.a.amount', { fixedCosts: [{ id: 'a', name: 'Rent', amount: '' }] }],
  ])('flags %s', (field, over) => {
    const r = validatePlan({ ...plan, ...over })
    expect(r.ok ? [] : Object.keys(r.errors)).toEqual([field])
  })
  it('allows a one-day semester', () => expect(validatePlan({ ...plan, endDate: plan.startDate }).ok).toBe(true))
})
