import { describe, expect, it } from 'vitest'
import { MAX_BACKUP_BYTES, createBackup, parseBackup } from './backup'
import type { AppData } from './types'

const data: AppData = {
  plan: { until: '2026-01-14', setAside: [{ id: 'f1', name: 'Boarding', amount: 800000 }], savings: 5000, waiting: [{ id: 'w1', name: '2nd give', amount: 50000 }] },
  incomes: [{ id: 'i1', date: '2026-01-05', amount: 50000, note: '1st give', createdAt: 1 }, { id: 'i2', date: '2026-01-07', amount: 100, note: '', createdAt: 3 }],
  expenses: [
    { id: 'e1', date: '2026-01-05', amount: 4550, category: 'Food', note: 'lunch', createdAt: 1 },
    { id: 'e2', date: '2026-01-06', amount: 1300, category: 'Load/Data', note: '', createdAt: 2 },
  ],
}
const good = () => JSON.parse(createBackup(data, new Date(0)))
const parse = (o: unknown) => parseBackup(JSON.stringify(o))

it('round-trips a backup', () => expect(parse(good())).toEqual({ ok: true, data }))
it('round-trips an empty app', () => {
  const empty: AppData = { plan: null, incomes: [], expenses: [] }
  expect(parseBackup(createBackup(empty, new Date(0)))).toEqual({ ok: true, data: empty })
})
it('drops unknown fields', () => {
  const b = good()
  b.expenses[0].evil = 1
  b.incomes[0].evil = 1
  b.plan.evil = 1
  expect(parse(b)).toEqual({ ok: true, data })
})
it('reads a version 2 backup, keeping its bills and savings', () => {
  const plan = { startDate: '2026-01-05', allowance: 100, frequency: 'weekly', fixedCosts: data.plan!.setAside, savingsGoal: 5000 }
  expect(parse({ ...good(), version: 2, incomes: undefined, plan })).toEqual({
    ok: true, data: { plan: { until: null, setAside: data.plan!.setAside, savings: 5000, waiting: [] }, incomes: [], expenses: data.expenses } })
})

describe('rejects the whole file when', () => {
  const cases: [string, (b: any) => void][] = [
    ['the app name differs', (b) => { b.app = 'other' }],
    ['the version is newer', (b) => { b.version = 4 }],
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
    ['the last day is invalid', (b) => { b.plan.until = '2026-02-30' }],
    ['savings are negative', (b) => { b.plan.savings = -1 }],
    ['a bill is bad', (b) => { b.plan.setAside[0].amount = null }],
    ['bill ids repeat', (b) => { b.plan.setAside.push(b.plan.setAside[0]) }],
    ['waiting is missing', (b) => { delete b.plan.waiting }],
    ['incomes is missing', (b) => { delete b.incomes }],
    ['an income is fractional', (b) => { b.incomes[1].amount = 1.5 }],
    ['an income date does not exist', (b) => { b.incomes[1].date = '2026-02-30' }],
    ['income ids repeat', (b) => { b.incomes[1].id = 'i1' }],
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
