import { useState } from 'react'
import { canAfford } from '../core/afford'
import { computeBudget } from '../core/budget'
import { formatMoney, parseMoney } from '../core/money'
import type { AppData } from '../core/types'
import { AmountInput, Keypad } from './AmountPad'
import { Mascot } from './Mascot'
import { SheetHeader } from './Sheet'

/** Shows what a purchase would do to the budget. Saves nothing by itself. */
export function AffordForm({ data, today, onBuy }: { data: AppData; today: string; onBuy: (amount: number) => void }) {
  const [amount, setAmount] = useState('')
  const budget = computeBudget(data, today)
  const typed = parseMoney(amount)
  const price = typed.ok ? typed.value : 0
  if (budget.status !== 'active') {
    return (
      <div>
        <SheetHeader title="Can I afford this?" />
        <p className="mt-4 text-soft">Add your money and choose how long it should last first.</p>
      </div>
    )
  }

  const verdict = price > 0 ? canAfford(budget, price) : null
  const answer = !verdict
    ? { mood: 'happy' as const, title: 'How much is it?', text: `You can still spend ${formatMoney(Math.max(0, budget.safeToday))} today.` }
    : verdict.kind === 'yes'
      ? { mood: 'happy' as const, title: 'Yes, it fits today', text: `You'd still have ${formatMoney(verdict.leftToday)} for the rest of today.` }
      : verdict.kind === 'no'
        ? { mood: 'worried' as const, title: 'Not right now', text: `You're ${formatMoney(verdict.short)} short, without touching your bills and savings.` }
        : {
            mood: 'alert' as const,
            title: "You can, but it's over today's limit",
            text: `You'd have ${formatMoney(verdict.perDay)} a day for the next ${verdict.days} day${verdict.days === 1 ? '' : 's'}. Your limit today is ${formatMoney(verdict.before)}.`,
          }

  return (
    <div>
      <SheetHeader title="Can I afford this?" />
      <AmountInput value={amount} onChange={setAmount} error={amount && !typed.ok ? typed.error : undefined} />
      <div className="mt-2 flex min-h-28 items-center gap-3 rounded-[22px] bg-well p-3" aria-live="polite">
        <Mascot mood={answer.mood} className="w-20 shrink-0 [&_svg]:block [&_svg]:overflow-visible" />
        <div>
          <p className={`font-display text-lg leading-tight font-bold ${answer.mood === 'worried' ? 'text-bad' : ''}`}>{answer.title}</p>
          <p className="mt-1 text-sm text-soft">{answer.text}</p>
        </div>
      </div>
      <Keypad value={amount} onChange={setAmount} />
      <button type="button" disabled={price === 0} onClick={() => onBuy(price)} className="mt-3 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink disabled:opacity-45">
        I'm buying it
      </button>
    </div>
  )
}
