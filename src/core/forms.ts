import { daysBetween, isValidDate } from './dates'
import { parseMoney } from './money'
import { isCategory, isFrequency, type ExpenseFields, type FixedCost, type Plan } from './types'

export const MAX_NOTE = 200
export const MAX_NAME = 60
export const MAX_FIXED_COSTS = 50
export const MAX_SEMESTER_DAYS = 731

export type Errors = Record<string, string>
export type Result<T> = { ok: true; value: T } | { ok: false; errors: Errors }

export interface ExpenseDraft {
  date: string
  amount: string
  category: string
  note: string
}

export interface PlanDraft {
  startDate: string
  endDate: string
  allowance: string
  frequency: string
  fixedCosts: { id: string; name: string; amount: string }[]
  savingsGoal: string
}

/** Reads a money field, recording an error under `field`. */
function money(text: string, field: string, errors: Errors, mustBePositive: boolean): number {
  const result = parseMoney(text)
  if (!result.ok) errors[field] = result.error
  else if (mustBePositive && result.value === 0) errors[field] = 'Enter an amount above zero.'
  else return result.value
  return 0
}

export function validateExpense(draft: ExpenseDraft): Result<ExpenseFields> {
  const errors: Errors = {}
  const amount = money(draft.amount, 'amount', errors, true)
  const { date, category } = draft
  const note = draft.note.trim()
  if (!isValidDate(date)) errors.date = 'Choose a valid date.'
  if (note.length > MAX_NOTE) errors.note = `Keep the note under ${MAX_NOTE} characters.`
  if (!isCategory(category)) {
    errors.category = 'Choose a category.'
    return { ok: false, errors }
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { date, amount, category, note } }
}

export function semesterError(startDate: string, endDate: string): string | null {
  if (endDate < startDate) return 'The end date must be on or after the start date.'
  if (daysBetween(startDate, endDate) >= MAX_SEMESTER_DAYS) return 'A semester can be at most 2 years long.'
  return null
}

export function validatePlan(draft: PlanDraft): Result<Plan> {
  const errors: Errors = {}
  const { startDate, endDate, frequency } = draft
  if (!isValidDate(startDate)) errors.startDate = 'Choose a valid start date.'
  if (!isValidDate(endDate)) errors.endDate = 'Choose a valid end date.'
  if (!errors.startDate && !errors.endDate) {
    const error = semesterError(startDate, endDate)
    if (error) errors.endDate = error
  }
  const allowance = money(draft.allowance, 'allowance', errors, true)
  const savingsGoal = draft.savingsGoal.trim() === '' ? 0 : money(draft.savingsGoal, 'savingsGoal', errors, false)
  const fixedCosts: FixedCost[] = draft.fixedCosts.map((cost) => {
    const name = cost.name.trim()
    if (!name) errors[`fixed.${cost.id}.name`] = 'Enter a name.'
    else if (name.length > MAX_NAME) errors[`fixed.${cost.id}.name`] = `Keep the name under ${MAX_NAME} characters.`
    return { id: cost.id, name, amount: money(cost.amount, `fixed.${cost.id}.amount`, errors, true) }
  })
  if (fixedCosts.length > MAX_FIXED_COSTS) errors.fixedCosts = `Use at most ${MAX_FIXED_COSTS} fixed costs.`
  if (!isFrequency(frequency)) {
    errors.frequency = 'Choose how often you get your allowance.'
    return { ok: false, errors }
  }
  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, value: { startDate, endDate, allowance, frequency, fixedCosts, savingsGoal } }
}
