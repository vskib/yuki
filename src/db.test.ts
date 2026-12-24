import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { addExpense, db, deleteExpense, getSnapshot, replaceAll, savePlan, updateExpense } from './db'
import type { Expense, Plan } from './core/types'

const plan: Plan = { startDate: '2026-01-05', endDate: '2026-05-29', allowance: 150000, frequency: 'weekly', fixedCosts: [], savingsGoal: 0 }
const fields = { date: '2026-01-05', amount: 100, category: 'Food' as const, note: '' }
const other: Expense = { id: 'new', ...fields, createdAt: 1 }

beforeEach(async () => { await replaceAll({ plan: null, expenses: [] }) })

it('starts with no plan', async () => expect(await getSnapshot()).toEqual({ plan: null, expenses: [] }))

it('adds, edits and deletes an expense', async () => {
  const id = await addExpense(fields)
  await updateExpense(id, { ...fields, amount: 250 })
  expect((await getSnapshot()).expenses).toMatchObject([{ id, amount: 250 }])
  await deleteExpense(id)
  expect((await getSnapshot()).expenses).toEqual([])
})
it('says so when the expense being edited is gone', async () => {
  await expect(updateExpense('missing', fields)).rejects.toThrow()
})
it('replaces everything on import', async () => {
  await addExpense(fields)
  await savePlan(plan)
  await replaceAll({ plan: null, expenses: [other] })
  expect(await getSnapshot()).toEqual({ plan: null, expenses: [other] })
})
it('keeps the old data when an import fails part-way', async () => {
  await savePlan(plan)
  await addExpense(fields)
  const before = await getSnapshot()
  await expect(replaceAll({ plan: null, expenses: [other, { ...other }] })).rejects.toThrow()
  expect(await getSnapshot()).toEqual(before)
  expect(db.isOpen()).toBe(true)
})
