import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { isCounted, sum } from '../core/budget'
import { formatDay } from '../core/dates'
import { formatMoney } from '../core/money'
import { CATEGORIES, type AppData, type Expense } from '../core/types'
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

export function History({ data: { incomes, expenses }, today, onEdit }: { data: AppData; today: string; onEdit: (e: Expense) => void }) {
  const [shown, setShown] = useState(PAGE)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const filtering = search.trim() !== '' || category !== ''
  const matches = useMemo(() => {
    const words = search.trim().toLowerCase()
    return expenses.filter((e) => (!category || e.category === category) && `${e.note} ${e.category}`.toLowerCase().includes(words))
  }, [expenses, search, category])
  const groups = useMemo(() => groupByDate(matches), [matches])

  return (
    <div className="px-4">
      <h1 className="px-1 text-[28px] font-bold">History</h1>
      {expenses.length > 0 && (
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
          <label className="relative">
            <span className="sr-only">Search expenses</span>
            <Search size={18} aria-hidden className="absolute top-[15px] left-3.5 text-soft" />
            <input type="search" placeholder="Search" value={search} maxLength={60} onChange={(e) => setSearch(e.target.value)} className="field !bg-card !pl-10 shadow-soft" />
          </label>
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="field w-36 !bg-card shadow-soft">
            <option value="">All types</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {filtering && (
        <p role="status" className="mt-3 px-1 text-soft">
          {matches.length === 0 ? 'No expenses match. Try another word or type.' : `${matches.length} found, ${formatMoney(sum(matches))} in total`}
        </p>
      )}
      {expenses.length === 0 && (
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
            {incomes.length > 0 && !isCounted(date, incomes) && (
              <p className="mx-2 mt-2 rounded-xl bg-well px-3 py-2 text-sm text-soft">Not counted. This is before the first money you added.</p>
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
