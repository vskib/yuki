import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import type { AppData, Expense } from './core/types'
import { addExpense, addIncome, addReserve, deleteExpense, deleteIncome, getSnapshot, removeReserve, replaceAll, setPlan, updateExpense, updateIncome } from './db'

const empty: AppData = { plan: null, incomes: [], expenses: [] }
const fields = { date: '2026-01-05', amount: 100, category: 'Food' as const, note: '' }
const money = { date: '2026-01-05', amount: 50000, note: '1st give' }
const other: Expense = { id: 'new', ...fields, createdAt: 1 }

beforeEach(() => replaceAll(empty))

it('starts empty', async () => expect(await getSnapshot()).toEqual(empty))

it('adds, edits and deletes an expense', async () => {
  const id = await addExpense(fields)
  await updateExpense(id, { ...fields, amount: 250 })
  expect((await getSnapshot()).expenses).toMatchObject([{ id, amount: 250 }])
  await deleteExpense(id)
  expect((await getSnapshot()).expenses).toEqual([])
})
it('adds, edits and deletes money received, and sets how long it lasts', async () => {
  const id = await addIncome(money, { until: '2026-01-14' })
  expect((await getSnapshot()).plan).toEqual({ until: '2026-01-14', setAside: [], savings: 0, waiting: [] })
  await updateIncome(id, { ...money, amount: 70000 })
  expect((await getSnapshot()).incomes).toMatchObject([{ id, amount: 70000 }])
  await deleteIncome(id)
  expect((await getSnapshot()).incomes).toEqual([])
})
it('says so when the record being edited is gone', async () => {
  await expect(updateExpense('missing', fields)).rejects.toThrow()
  await expect(updateIncome('missing', money)).rejects.toThrow()
})
it('changes one part of the plan without touching the rest', async () => {
  await setPlan({ savings: 500 })
  await addReserve('setAside', { name: 'Rent', amount: 200 })
  await setPlan({ until: '2026-01-14' })
  expect((await getSnapshot()).plan).toMatchObject({ savings: 500, until: '2026-01-14', setAside: [{ name: 'Rent', amount: 200 }] })
})
it('paying a bill logs the expense and removes the bill together', async () => {
  await addReserve('setAside', { name: 'Rent', amount: 200 })
  const id = (await getSnapshot()).plan!.setAside[0]!.id
  await addExpense(fields, id)
  expect(await getSnapshot()).toMatchObject({ plan: { setAside: [] }, expenses: [{ amount: 100 }] })
  await expect(addExpense(fields, id)).rejects.toThrow()
  expect((await getSnapshot()).expenses).toHaveLength(1)
})
it('money that arrives stops being waited for', async () => {
  await addReserve('waiting', { name: '2nd give', amount: 50000 })
  const id = (await getSnapshot()).plan!.waiting[0]!.id
  await addIncome(money, { until: '2026-01-20', waitingId: id })
  expect(await getSnapshot()).toMatchObject({ plan: { waiting: [], until: '2026-01-20' }, incomes: [{ amount: 50000 }] })
})
it('removes a reserve', async () => {
  await addReserve('waiting', { name: 'x', amount: 1 })
  await removeReserve('waiting', (await getSnapshot()).plan!.waiting[0]!.id)
  expect((await getSnapshot()).plan!.waiting).toEqual([])
})
it('replaces everything on import', async () => {
  await addExpense(fields)
  await addIncome(money, { until: '2026-01-14' })
  await replaceAll({ ...empty, expenses: [other] })
  expect(await getSnapshot()).toEqual({ ...empty, expenses: [other] })
})
it('keeps the old data when an import fails part-way', async () => {
  await addIncome(money, { until: '2026-01-14' })
  await addExpense(fields)
  const before = await getSnapshot()
  await expect(replaceAll({ ...empty, expenses: [other, { ...other }] })).rejects.toThrow()
  expect(await getSnapshot()).toEqual(before)
})
