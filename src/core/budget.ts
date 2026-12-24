import { addMonthsClamped, countWeekdays, daysBetween } from './dates'
import type { Expense, Plan } from './types'

interface Totals {
  payments: number
  total: number
  fixedTotal: number
  /** total - fixed costs - savings goal. Negative when the plan cannot work. */
  spendable: number
  /** Every expense dated inside the semester, future-dated ones included. */
  spent: number
  moneyLeft: number
}

export type Budget =
  | { status: 'no-plan' }
  | (Totals & { status: 'before'; daysUntilStart: number; plannedDailyLimit: number })
  | (Totals & { status: 'active'; daysLeft: number; spentToday: number; dailyLimit: number; safeToday: number })
  | (Totals & { status: 'ended' })

export function countPayments({ startDate, endDate, frequency }: Pick<Plan, 'startDate' | 'endDate' | 'frequency'>): number {
  const days = daysBetween(startDate, endDate) + 1
  if (days <= 0) return 0
  switch (frequency) {
    case 'daily':
      return days
    case 'weekdays':
      return countWeekdays(startDate, endDate)
    case 'weekly':
      return Math.ceil(days / 7)
    case 'monthly': {
      // Always step from the original start day, so Jan 31 pays Feb 28 and then Mar 31.
      let n = 0
      while (addMonthsClamped(startDate, n) <= endDate) n++
      return n
    }
  }
}

export const isCounted = (date: string, plan: Plan | null): boolean =>
  plan !== null && date >= plan.startDate && date <= plan.endDate

export const sum = (items: readonly { amount: number }[]): number => items.reduce((t, i) => t + i.amount, 0)

export function computeBudget(plan: Plan | null, expenses: readonly Expense[], today: string): Budget {
  if (!plan) return { status: 'no-plan' }

  const payments = countPayments(plan)
  const total = plan.allowance * payments
  const fixedTotal = sum(plan.fixedCosts)
  const spendable = total - fixedTotal - plan.savingsGoal
  const counted = expenses.filter((e) => isCounted(e.date, plan))
  const spent = sum(counted)
  const totals: Totals = { payments, total, fixedTotal, spendable, spent, moneyLeft: spendable - spent }

  if (today > plan.endDate) return { status: 'ended', ...totals }
  if (today < plan.startDate) {
    const semesterDays = daysBetween(plan.startDate, plan.endDate) + 1
    return {
      status: 'before', ...totals,
      daysUntilStart: daysBetween(today, plan.startDate),
      plannedDailyLimit: Math.floor(totals.moneyLeft / semesterDays),
    }
  }
  const spentToday = sum(counted.filter((e) => e.date === today))
  const daysLeft = daysBetween(today, plan.endDate) + 1
  const dailyLimit = Math.floor((spendable - (spent - spentToday)) / daysLeft)
  return { status: 'active', ...totals, daysLeft, spentToday, dailyLimit, safeToday: dailyLimit - spentToday }
}

export interface Overspend {
  kind: 'plan' | 'semester' | 'today'
  amount: number
}

/** The most serious overspending problem, or null when on track. */
export function overspend(budget: Budget): Overspend | null {
  if (budget.status === 'no-plan') return null
  if (budget.spendable < 0) return { kind: 'plan', amount: -budget.spendable }
  if (budget.moneyLeft < 0) return { kind: 'semester', amount: -budget.moneyLeft }
  if (budget.status === 'active' && budget.safeToday < 0) return { kind: 'today', amount: -budget.safeToday }
  return null
}
