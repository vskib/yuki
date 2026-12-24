import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'

it('keeps expenses but asks for a new plan when upgrading from the semester version', async () => {
  const old = new Dexie('self-daily-budget-planner')
  old.version(1).stores({ expenses: 'id, date', settings: 'key' })
  const expense = { id: 'e', date: '2026-01-05', amount: 100, category: 'Food', note: '', createdAt: 1 }
  await old.table('expenses').add(expense)
  await old.table('settings').put({ key: 'plan', plan: { startDate: '2026-01-05', endDate: '2026-05-29', allowance: 1, frequency: 'daily', fixedCosts: [], savingsGoal: 0 } })
  old.close()
  const { getSnapshot } = await import('./db')
  expect(await getSnapshot()).toEqual({ plan: null, expenses: [expense] })
})
