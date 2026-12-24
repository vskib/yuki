import { ChartColumn, Flame, Scale } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo, useState, type PointerEvent } from 'react'
import { formatDay } from '../core/dates'
import { spendingReport, streak, type SpendingReport } from '../core/insights'
import { formatMoney } from '../core/money'
import type { AppData } from '../core/types'
import { CATEGORY_STYLE } from './categories'
import { Mascot } from './Mascot'
import { PopIcon } from './PopIcon'

const RANGES = [7, 30]

export function Insights({ data: { expenses }, today }: { data: AppData; today: string }) {
  const [length, setLength] = useState(7)
  const report = useMemo(() => spendingReport(expenses, today, length), [expenses, today, length])
  const days = useMemo(() => streak(expenses, today), [expenses, today])
  const change = report.total - report.previousTotal

  return (
    <div className="space-y-4 px-4">
      <h1 className="px-1 text-[28px] font-bold">Insights</h1>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Range">
        {RANGES.map((n) => (
          <button key={n} type="button" aria-pressed={length === n} onClick={() => setLength(n)} className="h-11 rounded-full bg-card font-semibold shadow-soft aria-pressed:bg-collar aria-pressed:text-collar-ink">
            Last {n} days
          </button>
        ))}
      </div>

      {report.total === 0 ? (
        <div className="pt-8 text-center">
          <Mascot mood="asleep" className="mx-auto w-40" />
          <p className="mt-4 text-lg font-semibold">No spending in the last {length} days</p>
          <p className="text-soft">Log an expense to see where your money goes.</p>
        </div>
      ) : (
        <>
          <section className="rounded-[26px] bg-card p-5 shadow-soft">
            <h2 className="font-sans font-semibold text-soft">Spent in the last {length} days</h2>
            <p className="font-display text-4xl font-bold">{formatMoney(report.total)}</p>
            <DayBars key={length} days={report.days} />
          </section>

          <div className="grid grid-cols-2 gap-4">
            <Fact icon={ChartColumn} label="Average a day" value={formatMoney(report.average)} />
            <Fact icon={Flame} label="Logging streak" value={`${days} day${days === 1 ? '' : 's'}`} />
          </div>

          {report.hasPrevious && (
            <section className="flex items-center gap-3 rounded-[26px] bg-card p-4 shadow-soft">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-tint text-accent"><PopIcon icon={Scale} size={20} /></span>
              <p className="font-semibold">
                {change === 0 ? `The same as the ${length} days before.` : `${formatMoney(Math.abs(change))} ${change < 0 ? 'less' : 'more'} than the ${length} days before.`}
              </p>
            </section>
          )}

          <section className="rounded-[26px] bg-card p-5 shadow-soft">
            <h2 className="text-lg font-bold">Where it went</h2>
            <ul className="mt-3 space-y-4">
              {report.categories.map(({ category, amount, percent }, i) => {
                const { icon, color } = CATEGORY_STYLE[category]
                return (
                  <li key={category} className="grid grid-cols-[auto_1fr] items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-2xl text-white" style={{ background: color }}>
                      <PopIcon icon={icon} delay={i * 0.05} />
                    </span>
                    <div>
                      <p className="flex justify-between gap-2">
                        <span className="font-semibold">{category} <span className="font-normal text-soft">{percent}%</span></span>
                        <span className="font-display font-bold">{formatMoney(amount)}</span>
                      </p>
                      <div className="mt-1.5 h-2 rounded-full bg-well">
                        <motion.div
                          className="h-2 rounded-full bg-collar"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(2, (amount * 100) / report.categories[0]!.amount)}%` }}
                          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                        />
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}

/** One bar per day. Touch or slide across it to read any day; each bar is also a labeled button. */
function DayBars({ days }: { days: SpendingReport['days'] }) {
  const [selected, setSelected] = useState(days.length - 1)
  const most = Math.max(...days.map((d) => d.amount))
  const day = days[selected]!

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - box.left) / box.width) * days.length)
    setSelected(Math.min(days.length - 1, Math.max(0, index)))
  }

  return (
    <div className="mt-4">
      <p className="text-sm" aria-live="polite">
        <span className="font-bold">{formatMoney(day.amount)}</span> <span className="text-soft">on {formatDay(day.date)}</span>
      </p>
      <div onPointerDown={point} onPointerMove={point} className="mt-2 flex h-32 touch-pan-y items-end border-b border-line">
        {days.map(({ date, amount }, i) => (
          <button
            key={date}
            type="button"
            aria-label={`${formatDay(date)}: ${formatMoney(amount)}`}
            aria-pressed={i === selected}
            onFocus={() => setSelected(i)}
            className="flex h-full flex-1 items-end justify-center"
          >
            <motion.span
              className={`w-[calc(100%-2px)] max-w-6 rounded-t-[4px] ${i === selected ? 'bg-accent' : 'bg-collar/45'}`}
              initial={{ height: 0 }}
              animate={{ height: amount ? `${Math.max(3, (amount * 100) / most)}%` : '0%' }}
              transition={{ type: 'spring', stiffness: 200, damping: 22, delay: Math.min(i * 0.02, 0.3) }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-soft" aria-hidden>
        {days.length <= 7
          ? days.map(({ date }) => <span key={date} className="flex-1 text-center">{formatDay(date).slice(0, 3)}</span>)
          : [days[0]!, days[days.length - 1]!].map(({ date }) => <span key={date}>{formatDay(date, 'short')}</span>)}
      </div>
    </div>
  )
}

function Fact({ icon, label, value }: { icon: typeof Flame; label: string; value: string }) {
  return (
    <section className="rounded-[26px] bg-card p-4 shadow-soft">
      <span className="grid size-10 place-items-center rounded-2xl bg-tint text-accent"><PopIcon icon={icon} size={20} delay={0.1} /></span>
      <h2 className="mt-2.5 font-sans text-sm font-medium text-soft">{label}</h2>
      <p className="font-display text-xl font-bold">{value}</p>
    </section>
  )
}
