import { describe, expect, it } from 'vitest'
import { MAX_BACKUP_BYTES, createBackup, parseBackup } from './backup'
import type { Expense, Plan } from './types'

const plan: Plan = { startDate: '2026-01-05', allowance: 150000, frequency: 'weekly',
  fixedCosts: [{ id: 'f1', name: 'Boarding', amount: 800000 }], savingsGoal: 5000 }
const expenses: Expense[] = [
  { id: 'e1', date: '2026-01-05', amount: 4550, category: 'Food', note: 'lunch', createdAt: 1 },
  { id: 'e2', date: '2026-01-06', amount: 1300, category: 'Load/Data', note: '', createdAt: 2 },
]
const good = () => JSON.parse(createBackup(plan, expenses, new Date(0)))
const parse = (o: unknown) => parseBackup(JSON.stringify(o))

it('round-trips a backup', () => expect(parse(good())).toEqual({ ok: true, data: { plan, expenses } }))
it('round-trips an empty app', () =>
  expect(parseBackup(createBackup(null, [], new Date(0)))).toEqual({ ok: true, data: { plan: null, expenses: [] } }))
it('drops unknown fields', () => {
  const b = good()
  b.expenses[0].evil = 1
  b.plan.evil = 1
  expect(parse(b)).toEqual({ ok: true, data: { plan, expenses } })
})

describe('rejects the whole file when', () => {
  const cases: [string, (b: any) => void][] = [
    ['the app name differs', (b) => { b.app = 'other' }],
    ['the version is newer', (b) => { b.version = 3 }],
    ['it came from the semester version', (b) => { b.version = 1 }],
    ['expenses is missing', (b) => { delete b.expenses }],
    ['plan is missing', (b) => { delete b.plan }],
    ['an expense is null', (b) => { b.expenses[1] = null }],
    ['an amount is fractional', (b) => { b.expenses[1].amount = 10.5 }],
    ['an amount is a string', (b) => { b.expenses[1].amount = '1300' }],
    ['an amount is zero', (b) => { b.expenses[1].amount = 0 }],
    ['an amount is negative', (b) => { b.expenses[1].amount = -1 }],
    ['an amount is too large', (b) => { b.expenses[1].amount = 1e15 }],
    ['a date does not exist', (b) => { b.expenses[1].date = '2026-02-30' }],
    ['a category is unknown', (b) => { b.expenses[1].category = 'Drinks' }],
    ['a note is too long', (b) => { b.expenses[1].note = 'x'.repeat(201) }],
    ['a note is missing', (b) => { delete b.expenses[1].note }],
    ['an id is empty', (b) => { b.expenses[1].id = '' }],
    ['ids repeat', (b) => { b.expenses[1].id = 'e1' }],
    ['createdAt is missing', (b) => { delete b.expenses[1].createdAt }],
    ['the allowance day is invalid', (b) => { b.plan.startDate = '2026-02-30' }],
    ['the frequency is unknown', (b) => { b.plan.frequency = 'constructor' }],
    ['the allowance is zero', (b) => { b.plan.allowance = 0 }],
    ['the savings goal is negative', (b) => { b.plan.savingsGoal = -1 }],
    ['a fixed cost is bad', (b) => { b.plan.fixedCosts[0].amount = null }],
    ['fixed cost ids repeat', (b) => { b.plan.fixedCosts.push(b.plan.fixedCosts[0]) }],
  ]
  it.each(cases)('%s', (_name, damage) => {
    const b = good()
    damage(b)
    const r = parse(b)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0)
  })
  it.each(['', '{', 'null', '[]', '"x"', '5'])('the text is %j', (t) => expect(parseBackup(t).ok).toBe(false))
  it('it is too large', () => expect(parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1)).ok).toBe(false))
  it('says which expense is wrong', () => {
    const b = good()
    b.expenses[1].amount = 0
    const r = parse(b)
    expect(!r.ok && r.errors[0]).toMatch(/Expense 2/)
  })
})
