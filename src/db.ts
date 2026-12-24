import Dexie, { type EntityTable } from 'dexie'
import type { AppData, Expense, ExpenseFields, Plan } from './core/types'

// Every site under username.github.io shares one storage area, so the name must be distinctive.
export const db = new Dexie('self-daily-budget-planner') as Dexie & {
  expenses: EntityTable<Expense, 'id'>
  settings: EntityTable<{ key: string; plan: Plan }, 'key'>
}
db.version(1).stores({ expenses: 'id, date', settings: 'key' })
// Version 1 plans covered a whole semester, so their amounts mean something else now. Expenses stay.
db.version(2).upgrade((tx) => tx.table('settings').clear())

export async function addExpense(fields: ExpenseFields): Promise<string> {
  const id = crypto.randomUUID()
  await db.expenses.add({ ...fields, id, createdAt: Date.now() })
  return id
}

export async function updateExpense(id: string, fields: ExpenseFields): Promise<void> {
  await db.transaction('rw', db.expenses, async () => {
    const existing = await db.expenses.get(id)
    if (!existing) throw new Error('This expense no longer exists.')
    await db.expenses.put({ ...existing, ...fields })
  })
}

export const deleteExpense = (id: string): Promise<void> => db.expenses.delete(id)

export async function savePlan(plan: Plan): Promise<void> {
  await db.settings.put({ key: 'plan', plan })
}

/** Newest day first, and newest entry first within a day. */
export const getSnapshot = (): Promise<AppData> =>
  db.transaction('r', db.expenses, db.settings, async () => {
    const [expenses, record] = await Promise.all([db.expenses.toArray(), db.settings.get('plan')])
    expenses.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    return { plan: record?.plan ?? null, expenses }
  })

/** Replaces everything in one transaction. If any write fails, the old data stays. */
export async function replaceAll({ plan, expenses }: AppData): Promise<void> {
  await db.transaction('rw', db.expenses, db.settings, async () => {
    await db.expenses.clear()
    await db.settings.clear()
    await db.expenses.bulkAdd(expenses)
    if (plan) await db.settings.put({ key: 'plan', plan })
  })
}
