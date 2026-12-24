import { overspend, type Budget } from './budget'
import { formatMoney } from './money'

export interface CatMessage {
  mood: 'asleep' | 'happy' | 'alert' | 'worried'
  text: string
}

/** What the cat says about the budget right now. */
export function catSays(budget: Budget): CatMessage {
  if (budget.status === 'no-money') {
    return { mood: 'happy', text: "Add the money you have and I'll work out what you can spend each day." }
  }
  const over = overspend(budget)
  if (over) {
    const amount = formatMoney(over.amount)
    const text = {
      money: `You've logged ${amount} more than the money you got. Add any money I don't know about.`,
      held: `You're ${amount} into the money you set aside for bills and savings.`,
      today: `You're ${amount} over today's limit. The days ahead will have a little less.`,
    }[over.kind]
    return { mood: 'worried', text }
  }
  if (budget.status === 'no-date') {
    return { mood: 'alert', text: `You have ${formatMoney(budget.moneyLeft)}. Tell me how long it should last.` }
  }

  const { safeToday, dailyLimit, spentToday, waiting } = budget
  if (dailyLimit === 0) {
    return { mood: 'alert', text: `There is nothing left to spend.${waiting > 0 ? ` You're still waiting for ${formatMoney(waiting)}.` : ''}` }
  }
  if (safeToday === 0) return { mood: 'alert', text: "You've used exactly today's limit. Try to stop here." }
  if (safeToday * 5 <= dailyLimit) return { mood: 'alert', text: `Only ${formatMoney(safeToday)} left for today. Go easy.` }
  if (spentToday === 0) return { mood: 'happy', text: `Nothing spent yet today. You have ${formatMoney(safeToday)} to use.` }
  return { mood: 'happy', text: `You're on track, with ${formatMoney(safeToday)} left for today.` }
}
