export const CATEGORIES = ['Food', 'Transport', 'School', 'Load/Data', 'Boarding', 'Personal', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]

/** All amounts are integer centavos. All dates are local calendar days, YYYY-MM-DD. */
export interface ReserveFields {
  name: string
  amount: number
}

/** A bill being held back, or money that has not arrived yet. */
export interface Reserve extends ReserveFields {
  id: string
}

export interface Plan {
  /** The last day the money must last through. Null until chosen. */
  until: string | null
  /** Bills held back until paid. */
  setAside: Reserve[]
  savings: number
  /** Money expected on an unknown day. Never counted until it arrives. */
  waiting: Reserve[]
}

export const EMPTY_PLAN: Plan = { until: null, setAside: [], savings: 0, waiting: [] }

export interface IncomeFields {
  date: string
  amount: number
  note: string
}

export interface Income extends IncomeFields {
  id: string
  createdAt: number
}

export interface ExpenseFields extends IncomeFields {
  category: Category
}

export interface Expense extends ExpenseFields {
  id: string
  createdAt: number
}

export interface AppData {
  plan: Plan | null
  incomes: Income[]
  expenses: Expense[]
}

export const isCategory = (v: unknown): v is Category => (CATEGORIES as readonly unknown[]).includes(v)
