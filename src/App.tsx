import { useLiveQuery } from 'dexie-react-hooks'
import { ChartColumn, History as HistoryIcon, House, Plus, Wallet, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import type { Expense, Income, Reserve, Wallet as WalletName } from './core/types'
import { getSnapshot } from './db'
import { ExpenseForm } from './ui/ExpenseSheet'
import { History } from './ui/History'
import { IncomeForm } from './ui/IncomeSheet'
import { Insights } from './ui/Insights'
import { LookPicker } from './ui/LookSheet'
import { MoneyScreen } from './ui/MoneyScreen'
import { PopIcon } from './ui/PopIcon'
import { Sheet } from './ui/Sheet'
import { Today } from './ui/Today'
import { useToast } from './ui/Toast'
import { BalanceForm, TransferForm } from './ui/WalletSheets'
import { useToday } from './ui/useToday'

type Tab = 'today' | 'history' | 'insights' | 'money'
type Form = { kind: 'expense'; expense?: Expense; bill?: Reserve } | { kind: 'income'; income?: Income; waiting?: Reserve } | { kind: 'wallet'; wallet: WalletName } | { kind: 'transfer' } | { kind: 'design' }
const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'insights', label: 'Insights', icon: ChartColumn },
  { id: 'money', label: 'Money', icon: Wallet },
]

export function App() {
  const data = useLiveQuery(getSnapshot)
  const today = useToday()
  const [tab, setTab] = useState<Tab>('today')
  // The form outlives `open` so it can stay visible while the sheet slides away.
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Form>({ kind: 'expense' })
  const toast = useToast()
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onOfflineReady: () => toast('Ready to use offline'),
  })

  useEffect(() => {
    void navigator.storage?.persist?.().catch(() => {})
  }, [])

  const go = (next: Tab) => {
    setTab(next)
    window.scrollTo(0, 0)
  }
  const show = (next: Form) => {
    setForm(next)
    setOpen(true)
  }
  const edit = (expense: Expense) => show({ kind: 'expense', expense })
  const addMoney = () => show({ kind: 'income' })
  const close = () => setOpen(false)

  if (!data) return null
  return (
    <div className="mx-auto min-h-dvh max-w-md pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+120px)]">
      {needRefresh && (
        <div role="status" className="mx-4 mb-4 flex items-center justify-between gap-3 rounded-2xl bg-tint py-2 pr-2 pl-4 font-semibold">
          A new version is ready.
          <button type="button" onClick={() => void updateServiceWorker()} className="h-11 rounded-full bg-collar px-5 font-bold text-collar-ink">Update</button>
        </div>
      )}
      <main>
        {tab === 'today' && <Today data={data} today={today} onEdit={edit} onAddMoney={addMoney} onDesign={() => show({ kind: 'design' })} />}
        {tab === 'history' && <History data={data} today={today} onEdit={edit} />}
        {tab === 'insights' && <Insights data={data} today={today} />}
        {/* Stays mounted so half-typed entries survive switching tabs. */}
        <div hidden={tab !== 'money'}>
          <MoneyScreen
            data={data}
            today={today}
            onAddMoney={addMoney}
            onEditMoney={(income) => show({ kind: 'income', income })}
            onArrived={(waiting) => show({ kind: 'income', waiting })}
            onWallet={(wallet) => show({ kind: 'wallet', wallet })}
            onTransfer={() => show({ kind: 'transfer' })}
            onPay={(bill) => show({ kind: 'expense', bill })}
          />
        </div>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-page from-40% to-transparent pt-8 pb-[calc(env(safe-area-inset-bottom)+14px)]">
        <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2.5 px-4">
          <nav aria-label="Main" className="flex h-[68px] flex-1 rounded-full border border-line bg-card p-1.5 shadow-soft">
            {TABS.map(({ id, label, icon }) => {
              const on = tab === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={on ? 'page' : undefined}
                  onClick={() => go(id)}
                  className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold ${on ? 'text-accent' : 'text-soft'}`}
                >
                  {on && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-tint" transition={{ type: 'spring', stiffness: 460, damping: 34 }} />}
                  <PopIcon icon={icon} pop={on} className="relative" />
                  <span className="relative">{label}</span>
                </button>
              )
            })}
          </nav>
          <motion.button
            type="button"
            aria-label="Add expense"
            whileTap={{ scale: 0.86, rotate: 90 }}
            transition={{ type: 'spring', stiffness: 500, damping: 14 }}
            onClick={() => show({ kind: 'expense' })}
            className="grid size-[68px] shrink-0 place-items-center rounded-full bg-collar text-collar-ink shadow-soft"
          >
            <PopIcon icon={Plus} size={30} strokeWidth={2.6} />
          </motion.button>
        </div>
      </div>

      <Sheet open={open} onClose={close}>
        {form.kind === 'expense' && <ExpenseForm expense={form.expense} bill={form.bill} data={data} today={today} onClose={close} />}
        {form.kind === 'income' && <IncomeForm income={form.income} waiting={form.waiting} data={data} today={today} onClose={close} />}
        {form.kind === 'wallet' && <BalanceForm wallet={form.wallet} data={data} today={today} onClose={close} />}
        {form.kind === 'transfer' && <TransferForm data={data} today={today} onClose={close} />}
        {form.kind === 'design' && <LookPicker />}
      </Sheet>
    </div>
  )
}
