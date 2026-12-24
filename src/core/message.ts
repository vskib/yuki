import { overspend, type Budget } from './budget'
import { formatMoney } from './money'

export interface CatMessage {
  mood: 'asleep' | 'happy' | 'alert' | 'worried'
  text: string
}

/** What the cat says about the budget right now. */
export function catSays(budget: Budget): CatMessage {
  if (budget.status === 'no-plan') {
    return { mood: 'alert', text: "Set up your semester and I'll work out what you can spend each day." }
  }
  const over = overspend(budget)
  if (over) {
    const amount = formatMoney(over.amount)
    const text = {
      plan: `Your fixed costs and savings goal are ${amount} more than your allowance. Adjust your plan.`,
      semester: `You've spent ${amount} more than your whole semester budget.`,
      today: `You're ${amount} over today's limit. The days ahead will have a little less.`,
    }[over.kind]
    return { mood: 'worried', text }
  }
  if (budget.status === 'before') {
    const days = budget.daysUntilStart
    return { mood: 'asleep', text: `${days} day${days === 1 ? '' : 's'} until the semester starts. Plan on ${formatMoney(budget.plannedDailyLimit)} a day.` }
  }
  if (budget.status === 'ended') return { mood: 'happy', text: `The semester is over. You finished with ${formatMoney(budget.moneyLeft)} left.` }

  const { safeToday, dailyLimit, spentToday } = budget
  if (dailyLimit === 0) return { mood: 'alert', text: 'There is nothing left to spend for the rest of the semester.' }
  if (safeToday === 0) return { mood: 'alert', text: "You've used exactly today's limit. Try to stop here." }
  if (safeToday * 5 <= dailyLimit) return { mood: 'alert', text: `Only ${formatMoney(safeToday)} left for today. Go easy.` }
  if (spentToday === 0) return { mood: 'happy', text: `Nothing spent yet today. You have ${formatMoney(safeToday)} to use.` }
  return { mood: 'happy', text: `You're on track, with ${formatMoney(safeToday)} left for today.` }
}
