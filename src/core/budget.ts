import { addDays, addMonthsClamped, daysBetween, isWeekday } from './dates'
import type { Expense, Plan } from './types'

type Schedule = Pick<Plan, 'startDate' | 'frequency'>

interface Totals {
  fixedTotal: number
  /** One allowance - fixed costs - savings. Negative when the plan cannot work. */
  spendable: number
  /** Expenses dated within this allowance, later days included. */
  spent: number
  moneyLeft: number
  periodDays: number
  /** The day the next allowance arrives and the budget starts fresh. */
  nextAllowance: string
}

export type Budget =
  | { status: 'no-plan' }
  | (Totals & { status: 'before'; daysUntilStart: number; plannedDailyLimit: number })
  | (Totals & { status: 'active'; daysLeft: number; spentToday: number; dailyLimit: number; safeToday: number })

function firstAllowance({ startDate, frequency }: Schedule): string {
  let date = startDate
  if (frequency === 'weekdays') while (!isWeekday(date)) date = addDays(date, 1)
  return date
}

/** The allowance that covers `today`: the day it arrives and the day the next one does. */
export function currentPeriod(plan: Schedule, today: string): { start: string; next: string } {
  const first = firstAllowance(plan)
  const day = today < first ? first : today
  switch (plan.frequency) {
    case 'daily':
      return { start: day, next: addDays(day, 1) }
    case 'weekdays': {
      let start = day
      while (!isWeekday(start)) start = addDays(start, -1)
      let next = addDays(start, 1)
      while (!isWeekday(next)) next = addDays(next, 1)
      return { start, next }
    }
    case 'weekly': {
      const start = addDays(first, Math.floor(daysBetween(first, day) / 7) * 7)
      return { start, next: addDays(start, 7) }
    }
    case 'monthly': {
      // Always step from the original day, so Jan 31 pays Feb 28 and then Mar 31.
      let n = 1
      while (addMonthsClamped(first, n) <= day) n++
      return { start: addMonthsClamped(first, n - 1), next: addMonthsClamped(first, n) }
    }
  }
}

/** Expenses from before the first allowance are kept but belong to no budget. */
export const isCounted = (date: string, plan: Plan | null): boolean => plan !== null && date >= firstAllowance(plan)

export const sum = (items: readonly { amount: number }[]): number => items.reduce((t, i) => t + i.amount, 0)

export function computeBudget(plan: Plan | null, expenses: readonly Expense[], today: string): Budget {
  if (!plan) return { status: 'no-plan' }

  const { start, next } = currentPeriod(plan, today)
  const fixedTotal = sum(plan.fixedCosts)
  const spendable = plan.allowance - fixedTotal - plan.savingsGoal
  const counted = expenses.filter((e) => e.date >= start && e.date < next)
  const spent = sum(counted)
  const periodDays = daysBetween(start, next)
  const totals: Totals = { fixedTotal, spendable, spent, moneyLeft: spendable - spent, periodDays, nextAllowance: next }

  if (today < start) {
    return {
      status: 'before', ...totals,
      daysUntilStart: daysBetween(today, start),
      plannedDailyLimit: Math.floor(totals.moneyLeft / periodDays),
    }
  }
  const spentToday = sum(counted.filter((e) => e.date === today))
  const daysLeft = daysBetween(today, next)
  const dailyLimit = Math.floor((spendable - (spent - spentToday)) / daysLeft)
  return { status: 'active', ...totals, daysLeft, spentToday, dailyLimit, safeToday: dailyLimit - spentToday }
}

export interface Overspend {
  kind: 'plan' | 'allowance' | 'today'
  amount: number
}

/** The most serious overspending problem, or null when on track. */
export function overspend(budget: Budget): Overspend | null {
  if (budget.status === 'no-plan') return null
  if (budget.spendable < 0) return { kind: 'plan', amount: -budget.spendable }
  if (budget.moneyLeft < 0) return { kind: 'allowance', amount: -budget.moneyLeft }
  if (budget.status === 'active' && budget.safeToday < 0) return { kind: 'today', amount: -budget.safeToday }
  return null
}
