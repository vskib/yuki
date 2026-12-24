export const CATEGORIES = ['Food', 'Transport', 'School', 'Load/Data', 'Boarding', 'Personal', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]

export const FREQUENCIES = ['daily', 'weekdays', 'weekly', 'monthly'] as const
export type Frequency = (typeof FREQUENCIES)[number]

/** All amounts are integer centavos. All dates are local calendar days, YYYY-MM-DD. */
export interface FixedCost {
  id: string
  name: string
  amount: number
}

export interface Plan {
  startDate: string
  endDate: string
  allowance: number
  frequency: Frequency
  /** Whole-semester totals. */
  fixedCosts: FixedCost[]
  savingsGoal: number
}

export interface ExpenseFields {
  date: string
  amount: number
  category: Category
  note: string
}

export interface Expense extends ExpenseFields {
  id: string
  createdAt: number
}

export interface AppData {
  plan: Plan | null
  expenses: Expense[]
}

export const isCategory = (v: unknown): v is Category => (CATEGORIES as readonly unknown[]).includes(v)
export const isFrequency = (v: unknown): v is Frequency => (FREQUENCIES as readonly unknown[]).includes(v)
