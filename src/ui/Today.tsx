import { CalendarDays, Gauge, Info, Wallet, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo } from 'react'
import { computeBudget, overspend, sum, type Budget } from '../core/budget'
import { daysBetween, formatDay } from '../core/dates'
import { catSays } from '../core/message'
import { formatMoney } from '../core/money'
import type { AppData, Expense } from '../core/types'
import { ExpenseList } from './ExpenseList'
import { CAT_NAME } from './catArt'
import { Mascot } from './Mascot'
import { PopIcon } from './PopIcon'

interface Props {
  data: AppData
  today: string
  onEdit: (e: Expense) => void
  onPlan: () => void
}

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`

export function Today({ data: { plan, expenses }, today, onEdit, onPlan }: Props) {
  const budget = useMemo(() => computeBudget(plan, expenses, today), [plan, expenses, today])
  const todays = expenses.filter((e) => e.date === today)
  const message = catSays(budget)
  const worried = message.mood === 'worried'

  return (
    <>
      <header className="px-5">
        <h1 className="text-[28px] leading-tight font-bold">{formatDay(today)}</h1>
        {plan && budget.status === 'active' && (
          <p className="text-soft">Day {daysBetween(plan.startDate, today) + 1} of the semester, {days(budget.daysLeft)} left</p>
        )}
      </header>

      <section aria-label="Budget status" className="relative mt-5 flex min-h-40 items-end">
        <div className={`absolute inset-x-0 bottom-0 h-28 transition-colors duration-500 ${worried ? 'bg-[#bf2237]' : 'bg-collar'}`} />
        <Mascot mood={message.mood} className={`relative shrink-0 [&_svg]:block [&_svg]:overflow-visible ${message.mood === 'happy' ? 'mb-2 ml-2.5 w-[136px]' : 'ml-2 w-32'}`} />
        <motion.div
          key={message.text}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.08 }}
          style={{ originX: 0 }}
          className="relative mr-4 mb-4 ml-3 flex-1 rounded-[22px] bg-card px-4 py-3 shadow-soft"
        >
          <span aria-hidden className="absolute bottom-7 -left-1.5 size-4 rotate-45 rounded-[3px] bg-card" />
          <p className="relative font-display font-bold text-accent">{CAT_NAME}</p>
          <p role="status" className={`relative leading-snug font-semibold ${worried ? 'text-bad' : ''}`}>{message.text}</p>
        </motion.div>
      </section>

      <div className="space-y-4 px-4 pt-4">
        {budget.status === 'no-plan' ? (
          <button type="button" onClick={onPlan} className="h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink">
            Set up my plan
          </button>
        ) : (
          <Numbers budget={budget} />
        )}

        <section className="rounded-[26px] bg-card p-3 shadow-soft">
          <div className="flex items-baseline justify-between px-2 pt-1">
            <h2 className="text-lg font-bold">Today's expenses</h2>
            {todays.length > 0 && <span className="font-semibold text-soft">{formatMoney(sum(todays))}</span>}
          </div>
          {todays.length ? (
            <ExpenseList expenses={todays} onEdit={onEdit} />
          ) : (
            <p className="px-2 pt-1 pb-3 text-soft">Nothing logged yet. Tap the plus button to add one.</p>
          )}
          {todays.length > 0 && (budget.status === 'before' || budget.status === 'ended') && (
            <p className="flex gap-2 px-2 pb-2 text-sm text-soft">
              <Info size={18} className="mt-0.5 shrink-0" /> Today is outside your semester, so these are kept but not counted.
            </p>
          )}
        </section>
      </div>
    </>
  )
}

function Numbers({ budget }: { budget: Exclude<Budget, { status: 'no-plan' }> }) {
  const over = overspend(budget)
  const main = over
    ? { label: { plan: 'Your plan is short by', semester: 'Over your semester budget by', today: "Over today's limit by" }[over.kind], value: over.amount }
    : budget.status === 'active'
      ? { label: 'Safe to spend today', value: budget.safeToday }
      : budget.status === 'before'
        ? { label: 'Planned daily limit', value: budget.plannedDailyLimit }
        : { label: 'Left at the end', value: budget.moneyLeft }
  const active = budget.status === 'active' ? budget : null
  const text = formatMoney(main.value)
  // Long amounts get smaller type, then the full width of the card.
  const size = text.length <= 7 ? 'text-[clamp(2rem,11.8vw,3rem)]' : text.length <= 10 ? 'text-[clamp(1.5rem,8.4vw,2.25rem)]' : 'text-3xl'

  return (
    <>
      <section className="flex items-center gap-3 rounded-[26px] bg-card p-5 shadow-soft">
        <div className="min-w-0 flex-1">
          <h2 className="font-sans font-semibold text-soft">{main.label}</h2>
          <motion.p
            key={main.value}
            data-testid="main-number"
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            style={{ originX: 0 }}
            className={`font-display leading-tight font-bold tracking-tight ${size} ${over ? 'text-bad' : ''}`}
          >
            {text}
          </motion.p>
          {active && <p className="mt-1 text-sm text-soft">{formatMoney(active.spentToday)} spent today</p>}
        </div>
        {active && text.length <= 10 && <Ring used={active.dailyLimit > 0 ? active.spentToday / active.dailyLimit : 1} bad={Boolean(over)} />}
      </section>

      <div className="grid grid-cols-2 gap-4">
        <Tile icon={Wallet} label="Left for the semester" value={formatMoney(budget.moneyLeft)} bad={budget.moneyLeft < 0} />
        {active ? (
          <Tile icon={Gauge} label="Today's limit" value={formatMoney(Math.max(0, active.dailyLimit))} />
        ) : budget.status === 'before' ? (
          <Tile icon={CalendarDays} label="Until it starts" value={days(budget.daysUntilStart)} />
        ) : (
          <Tile icon={CalendarDays} label="Spent in total" value={formatMoney(budget.spent)} />
        )}
      </div>

      {budget.status !== 'ended' && (
        <p className="flex gap-2 px-2 text-sm text-soft">
          <Info size={18} className="mt-0.5 shrink-0" /> These numbers assume all of your future allowance arrives on time.
        </p>
      )}
    </>
  )
}

function Tile({ icon, label, value, bad }: { icon: LucideIcon; label: string; value: string; bad?: boolean }) {
  return (
    <section className="rounded-[26px] bg-card p-4 shadow-soft">
      <span className="grid size-10 place-items-center rounded-2xl bg-tint text-accent">
        <PopIcon icon={icon} size={20} delay={0.1} />
      </span>
      <h2 className="mt-2.5 font-sans text-sm font-medium text-soft">{label}</h2>
      <p className={`font-display text-xl font-bold break-words ${bad ? 'text-bad' : ''}`}>{value}</p>
    </section>
  )
}

function Ring({ used, bad }: { used: number; bad: boolean }) {
  const share = Math.min(1, Math.max(0, used))
  return (
    <div className="relative size-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="-rotate-90" aria-hidden>
        <circle cx="42" cy="42" r="35" fill="none" strokeWidth="10" className="stroke-well" />
        {share > 0 && (
          <motion.circle
            cx="42" cy="42" r="35" fill="none" strokeWidth="10" strokeLinecap="round"
            className={bad ? 'stroke-bad' : 'stroke-collar'}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: share }}
            transition={{ type: 'spring', stiffness: 90, damping: 18 }}
          />
        )}
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center leading-none">
        <span className="font-display text-lg font-bold">{used > 9.99 ? '999+' : Math.floor(used * 100)}%</span>
        <span className="text-xs text-soft">used</span>
      </p>
    </div>
  )
}
