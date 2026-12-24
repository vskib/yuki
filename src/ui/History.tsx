import { useMemo, useState } from 'react'
import { isCounted, sum } from '../core/budget'
import { formatDay } from '../core/dates'
import { formatMoney } from '../core/money'
import type { AppData, Expense } from '../core/types'
import { ExpenseList } from './ExpenseList'
import { Mascot } from './Mascot'

const PAGE = 30

function groupByDate(expenses: Expense[]): [string, Expense[]][] {
  const groups = new Map<string, Expense[]>()
  for (const e of expenses) {
    const group = groups.get(e.date)
    if (group) group.push(e)
    else groups.set(e.date, [e])
  }
  return [...groups]
}

export function History({ data: { plan, expenses }, today, onEdit }: { data: AppData; today: string; onEdit: (e: Expense) => void }) {
  const [shown, setShown] = useState(PAGE)
  const groups = useMemo(() => groupByDate(expenses), [expenses])

  return (
    <div className="px-4">
      <h1 className="px-1 text-[28px] font-bold">History</h1>
      {groups.length === 0 && (
        <div className="mt-10 text-center">
          <Mascot mood="asleep" className="mx-auto w-40" />
          <p className="mt-4 text-lg font-semibold">No expenses yet</p>
          <p className="text-soft">Tap the plus button to log your first one.</p>
        </div>
      )}
      <div className="mt-4 space-y-4">
        {groups.slice(0, shown).map(([date, items]) => (
          <section key={date} className="rounded-[26px] bg-card p-3 shadow-soft">
            <div className="flex items-center justify-between gap-3 px-2 pt-1">
              <div>
                <h2 className="text-lg leading-tight font-bold">{date === today ? 'Today' : formatDay(date)}</h2>
                <p className="text-sm text-soft">{formatDay(date, 'short')}</p>
              </div>
              <p className="font-display text-xl font-bold">
                <span className="sr-only">Total </span>
                {formatMoney(sum(items))}
              </p>
            </div>
            {plan && !isCounted(date, plan) && (
              <p className="mx-2 mt-2 rounded-xl bg-well px-3 py-2 text-sm text-soft">Not counted. This is before your first allowance.</p>
            )}
            <ExpenseList expenses={items} onEdit={onEdit} />
          </section>
        ))}
      </div>
      {groups.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE)} className="mt-4 h-12 w-full rounded-full bg-tint font-bold text-accent">
          Show earlier days
        </button>
      )}
    </div>
  )
}
