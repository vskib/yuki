import { overspend, type Budget } from './budget'
import { formatMoney } from './money'

export interface CatMessage {
  mood: 'asleep' | 'happy' | 'alert' | 'worried'
  text: string
}

export const inDays = (n: number): string => (n === 1 ? 'tomorrow' : `in ${n} days`)

/** What the cat says about the budget right now. */
export function catSays(budget: Budget): CatMessage {
  if (budget.status === 'no-plan') {
    return { mood: 'happy', text: "Tell me your allowance and I'll work out what you can spend each day." }
  }
  const over = overspend(budget)
  if (over) {
    const amount = formatMoney(over.amount)
    const next = budget.status === 'active' ? ` The next one comes ${inDays(budget.daysLeft)}.` : ''
    const text = {
      plan: `Your fixed costs and savings are ${amount} more than your allowance. Adjust your plan.`,
      allowance: `You've spent ${amount} more than your allowance.${next}`,
      today: `You're ${amount} over today's limit. The days ahead will have a little less.`,
    }[over.kind]
    return { mood: 'worried', text }
  }
  if (budget.status === 'before') {
    return { mood: 'asleep', text: `Your allowance comes ${inDays(budget.daysUntilStart)}. Plan on ${formatMoney(budget.plannedDailyLimit)} a day.` }
  }

  const { safeToday, dailyLimit, spentToday } = budget
  if (dailyLimit === 0) return { mood: 'alert', text: 'There is nothing left to spend until your next allowance.' }
  if (safeToday === 0) return { mood: 'alert', text: "You've used exactly today's limit. Try to stop here." }
  if (safeToday * 5 <= dailyLimit) return { mood: 'alert', text: `Only ${formatMoney(safeToday)} left for today. Go easy.` }
  if (spentToday === 0) return { mood: 'happy', text: `Nothing spent yet today. You have ${formatMoney(safeToday)} to use.` }
  return { mood: 'happy', text: `You're on track, with ${formatMoney(safeToday)} left for today.` }
}
