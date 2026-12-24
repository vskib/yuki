import Dexie, { type EntityTable } from 'dexie'
import { planFromVersion2 } from './core/backup'
import { EMPTY_PLAN, type AppData, type Expense, type ExpenseFields, type Income, type IncomeFields, type Plan, type ReserveFields, type Transfer, type TransferFields, type Wallet } from './core/types'
import { walletCorrection } from './core/wallets'

// Every site under username.github.io shares one storage area, so the name must be distinctive.
export const db = new Dexie('self-daily-budget-planner') as Dexie & {
  expenses: EntityTable<Expense, 'id'>
  incomes: EntityTable<Income, 'id'>
  transfers: EntityTable<Transfer, 'id'>
  settings: EntityTable<{ key: string; plan: Plan }, 'key'>
}
db.version(1).stores({ expenses: 'id, date', settings: 'key' })
// Version 1 plans covered a whole semester, so their amounts mean something else now. Expenses stay.
db.version(2).upgrade((tx) => tx.table('settings').clear())
// Version 2 had one fixed allowance. Its bills and savings carry over.
db.version(3).stores({ incomes: 'id, date' }).upgrade((tx) =>
  tx.table('settings').toCollection().modify((record: { plan: unknown }) => {
    record.plan = planFromVersion2(record.plan)
  }),
)

// Everything recorded before wallets existed counts as cash.
db.version(4).stores({ transfers: 'id, date' }).upgrade(async (tx) => {
  await tx.table('expenses').toCollection().modify({ wallet: 'Cash' })
  await tx.table('incomes').toCollection().modify({ wallet: 'Cash' })
})

export type ReserveList = 'setAside' | 'waiting'

const stamp = () => ({ id: crypto.randomUUID(), createdAt: Date.now() })

/** Changes the plan inside one transaction, so two quick edits cannot overwrite each other. */
const editPlan = (edit: (plan: Plan) => Partial<Plan>): Promise<void> =>
  db.transaction('rw', db.settings, async () => {
    const plan = (await db.settings.get('plan'))?.plan ?? EMPTY_PLAN
    await db.settings.put({ key: 'plan', plan: { ...plan, ...edit(plan) } })
  })

export const setPlan = (change: Partial<Pick<Plan, 'until' | 'savings'>>): Promise<void> => editPlan(() => change)

export const addReserve = (list: ReserveList, fields: ReserveFields): Promise<void> =>
  editPlan((plan) => ({ [list]: [...plan[list], { ...fields, id: crypto.randomUUID() }] }))

export const removeReserve = (list: ReserveList, id: string): Promise<void> =>
  editPlan((plan) => {
    if (!plan[list].some((r) => r.id === id)) throw new Error('This entry no longer exists.')
    return { [list]: plan[list].filter((r) => r.id !== id) }
  })

/** With `billId`, also takes that bill off the set-aside list, so it is never counted twice. */
export const addExpense = (fields: ExpenseFields, billId?: string): Promise<string> =>
  db.transaction('rw', db.expenses, db.settings, async () => {
    const expense = { ...fields, ...stamp() }
    await db.expenses.add(expense)
    if (billId) await removeReserve('setAside', billId)
    return expense.id
  })

/** Records money that arrived, how long it should last, and that it is no longer being waited for. */
export const addIncome = (fields: IncomeFields, { until, waitingId }: { until: string; waitingId?: string }): Promise<string> =>
  db.transaction('rw', db.incomes, db.settings, async () => {
    const income = { ...fields, ...stamp() }
    await db.incomes.add(income)
    if (waitingId) await removeReserve('waiting', waitingId)
    await setPlan({ until })
    return income.id
  })

export const updateExpense = (id: string, fields: ExpenseFields): Promise<void> =>
  db.transaction('rw', db.expenses, async () => {
    const existing = await db.expenses.get(id)
    if (!existing) throw new Error('This expense no longer exists.')
    await db.expenses.put({ ...existing, ...fields })
  })

export const updateIncome = (id: string, fields: IncomeFields): Promise<void> =>
  db.transaction('rw', db.incomes, async () => {
    const existing = await db.incomes.get(id)
    if (!existing) throw new Error('This record no longer exists.')
    await db.incomes.put({ ...existing, ...fields })
  })

/** Makes a wallet match what it really holds, recording the difference as money or as spending. */
export const correctWallet = (wallet: Wallet, actual: number, today: string): Promise<void> =>
  db.transaction('rw', db.expenses, db.incomes, db.transfers, db.settings, async () => {
    const amount = walletCorrection(await getSnapshot(), wallet, actual, today)
    const record = { date: today, amount: Math.abs(amount), note: `${wallet} balance update`, wallet, ...stamp() }
    if (amount > 0) await db.incomes.add(record)
    if (amount < 0) await db.expenses.add({ ...record, category: 'Other' })
  })

export async function addTransfer(fields: TransferFields): Promise<void> {
  await db.transfers.add({ ...fields, ...stamp() })
}

export const deleteTransfer = (id: string): Promise<void> => db.transfers.delete(id)
export const deleteExpense = (id: string): Promise<void> => db.expenses.delete(id)
export const deleteIncome = (id: string): Promise<void> => db.incomes.delete(id)

const newestFirst = (a: Transfer | Income, b: Transfer | Income) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt

/** Newest day first, and newest entry first within a day. */
export const getSnapshot = (): Promise<AppData> =>
  db.transaction('r', db.expenses, db.incomes, db.transfers, db.settings, async () => {
    const [expenses, incomes, transfers, record] = await Promise.all([db.expenses.toArray(), db.incomes.toArray(), db.transfers.toArray(), db.settings.get('plan')])
    return {
      plan: record?.plan ?? null,
      incomes: incomes.sort(newestFirst),
      expenses: expenses.sort(newestFirst),
      transfers: transfers.sort(newestFirst),
    }
  })

/** Replaces everything in one transaction. If any write fails, the old data stays. */
export const replaceAll = ({ plan, incomes, expenses, transfers }: AppData): Promise<void> =>
  db.transaction('rw', db.expenses, db.incomes, db.transfers, db.settings, async () => {
    await Promise.all([db.expenses.clear(), db.incomes.clear(), db.transfers.clear(), db.settings.clear()])
    await db.incomes.bulkAdd(incomes)
    await db.transfers.bulkAdd(transfers)
    await db.expenses.bulkAdd(expenses)
    if (plan) await db.settings.put({ key: 'plan', plan })
  })
