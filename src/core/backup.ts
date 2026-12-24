import { isValidDate } from './dates'
import { MAX_FIXED_COSTS, MAX_NAME, MAX_NOTE, semesterError } from './forms'
import { isMoney } from './money'
import { isCategory, isFrequency, type AppData, type Expense, type FixedCost, type Plan } from './types'

const APP = 'self-daily-budget-planner'
const VERSION = 1
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const MAX_EXPENSES = 50_000

export type BackupResult = { ok: true; data: AppData } | { ok: false; errors: string[] }

export const createBackup = (plan: Plan | null, expenses: readonly Expense[], now: Date): string =>
  JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), plan, expenses }, null, 2)

type Raw = Record<string, unknown>
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100

function readExpense(raw: unknown): Expense | string {
  if (!isObject(raw)) return 'is not a record'
  const { id, date, amount, category, note, createdAt } = raw
  if (!isId(id)) return 'has no valid id'
  if (!isValidDate(date)) return 'has an invalid date'
  if (!isMoney(amount, 1)) return 'has an invalid amount'
  if (!isCategory(category)) return 'has an unknown category'
  if (typeof note !== 'string' || note.length > MAX_NOTE) return 'has an invalid note'
  if (typeof createdAt !== 'number' || !Number.isSafeInteger(createdAt) || createdAt < 0) return 'has an invalid creation time'
  return { id, date, amount, category, note, createdAt }
}

function readFixedCost(raw: unknown): FixedCost | null {
  if (!isObject(raw)) return null
  const { id, name, amount } = raw
  if (!isId(id) || typeof name !== 'string' || !name.trim() || name.length > MAX_NAME || !isMoney(amount, 1)) return null
  return { id, name, amount }
}

function readPlan(raw: unknown, errors: string[]): Plan | null {
  if (raw === null) return null
  const fail = (message: string) => {
    errors.push(`The plan ${message}.`)
    return null
  }
  if (!isObject(raw)) return fail('is missing or damaged')
  const { startDate, endDate, allowance, frequency, savingsGoal } = raw
  if (!isValidDate(startDate) || !isValidDate(endDate) || semesterError(startDate, endDate)) return fail('has invalid semester dates')
  if (!isMoney(allowance, 1)) return fail('has an invalid allowance')
  if (!isFrequency(frequency)) return fail('has an unknown allowance frequency')
  if (!isMoney(savingsGoal)) return fail('has an invalid savings goal')
  if (!Array.isArray(raw.fixedCosts) || raw.fixedCosts.length > MAX_FIXED_COSTS) return fail('has an invalid list of fixed costs')
  const fixedCosts: FixedCost[] = []
  for (const item of raw.fixedCosts) {
    const cost = readFixedCost(item)
    if (!cost || fixedCosts.some((c) => c.id === cost.id)) return fail('has an invalid fixed cost')
    fixedCosts.push(cost)
  }
  return { startDate, endDate, allowance, frequency, fixedCosts, savingsGoal }
}

/** Checks the whole file. Returns clean data only when every record is valid. */
export function parseBackup(text: string): BackupResult {
  const reject = (...errors: string[]): BackupResult => ({ ok: false, errors })
  if (text.length > MAX_BACKUP_BYTES) return reject('This file is too large to be a backup from this app.')
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return reject('This file is not readable as a backup.')
  }
  if (!isObject(raw) || raw.app !== APP) return reject('This file is not a backup from this app.')
  if (raw.version !== VERSION) return reject('This backup was made by a different version of the app.')
  if (!Array.isArray(raw.expenses)) return reject('The list of expenses is missing.')
  if (raw.expenses.length > MAX_EXPENSES) return reject('This backup has too many expenses.')

  const errors: string[] = []
  const plan = readPlan(raw.plan, errors)
  const expenses: Expense[] = []
  const ids = new Set<string>()
  raw.expenses.forEach((item: unknown, i) => {
    const expense = readExpense(item)
    if (typeof expense === 'string') errors.push(`Expense ${i + 1} ${expense}.`)
    else if (ids.has(expense.id)) errors.push(`Expense ${i + 1} repeats an earlier id.`)
    else {
      ids.add(expense.id)
      expenses.push(expense)
    }
  })
  return errors.length ? { ok: false, errors } : { ok: true, data: { plan, expenses } }
}
