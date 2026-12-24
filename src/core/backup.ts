import { isValidDate } from './dates'
import { MAX_NAME, MAX_NOTE, MAX_RESERVES } from './forms'
import { isMoney } from './money'
import { isCategory, type AppData, type Expense, type Income, type Plan, type Reserve } from './types'

const APP = 'self-daily-budget-planner'
const VERSION = 3
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const MAX_RECORDS = 50_000

export type BackupResult = { ok: true; data: AppData } | { ok: false; errors: string[] }

export const createBackup = ({ plan, incomes, expenses }: AppData, now: Date): string =>
  JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), plan, incomes, expenses }, null, 2)

type Raw = Record<string, unknown>
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100

function readIncome(raw: unknown): Income | string {
  if (!isObject(raw)) return 'is not a record'
  const { id, date, amount, note, createdAt } = raw
  if (!isId(id)) return 'has no valid id'
  if (!isValidDate(date)) return 'has an invalid date'
  if (!isMoney(amount, 1)) return 'has an invalid amount'
  if (typeof note !== 'string' || note.length > MAX_NOTE) return 'has an invalid note'
  if (typeof createdAt !== 'number' || !Number.isSafeInteger(createdAt) || createdAt < 0) return 'has an invalid creation time'
  return { id, date, amount, note, createdAt }
}

function readExpense(raw: unknown): Expense | string {
  const entry = readIncome(raw)
  if (typeof entry === 'string') return entry
  const { category } = raw as Raw
  return isCategory(category) ? { ...entry, category } : 'has an unknown category'
}

/** Reads every record in a list, noting each bad or repeated one. */
function readRecords<T extends { id: string }>(raw: unknown, label: string, read: (item: unknown) => T | string, errors: string[]): T[] {
  if (!Array.isArray(raw)) {
    errors.push(`The ${label.toLowerCase()} list is missing.`)
    return []
  }
  if (raw.length > MAX_RECORDS) {
    errors.push(`The ${label.toLowerCase()} list is too long.`)
    return []
  }
  const ids = new Set<string>()
  const records: T[] = []
  raw.forEach((item: unknown, i) => {
    const record = read(item)
    if (typeof record === 'string') errors.push(`${label} ${i + 1} ${record}.`)
    else if (ids.has(record.id)) errors.push(`${label} ${i + 1} repeats an earlier id.`)
    else {
      ids.add(record.id)
      records.push(record)
    }
  })
  return records
}

function readReserves(raw: unknown): Reserve[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_RESERVES) return null
  const reserves: Reserve[] = []
  for (const item of raw) {
    if (!isObject(item)) return null
    const { id, name, amount } = item
    if (!isId(id) || typeof name !== 'string' || !name.trim() || name.length > MAX_NAME || !isMoney(amount, 1)) return null
    if (reserves.some((r) => r.id === id)) return null
    reserves.push({ id, name, amount })
  }
  return reserves
}

function readPlan(raw: unknown, errors: string[]): Plan | null {
  if (raw === null) return null
  const fail = (message: string) => {
    errors.push(`The plan ${message}.`)
    return null
  }
  if (!isObject(raw)) return fail('is missing or damaged')
  const { until, savings } = raw
  const setAside = readReserves(raw.setAside)
  const waiting = readReserves(raw.waiting)
  if (until !== null && !isValidDate(until)) return fail('has an invalid last day')
  if (!isMoney(savings)) return fail('has invalid savings')
  if (!setAside) return fail('has an invalid bill')
  if (!waiting) return fail('has an invalid entry for money still to come')
  return { until, setAside, savings, waiting }
}

/** Version 2 had one fixed allowance. Its bills and savings still make sense; the schedule does not. */
export const planFromVersion2 = (raw: unknown): unknown =>
  isObject(raw) ? { until: null, setAside: raw.fixedCosts, savings: raw.savingsGoal, waiting: [] } : raw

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
  if (raw.version !== VERSION && raw.version !== 2) return reject('This backup was made by a different version of the app.')

  const old = raw.version === 2
  const errors: string[] = []
  const plan = readPlan(old ? planFromVersion2(raw.plan) : raw.plan, errors)
  const incomes = old ? [] : readRecords(raw.incomes, 'Money', readIncome, errors)
  const expenses = readRecords(raw.expenses, 'Expense', readExpense, errors)
  return errors.length ? { ok: false, errors } : { ok: true, data: { plan, incomes, expenses } }
}
