import { CalendarRange, HandCoins, Info, PiggyBank, Plus, ReceiptText, Trash2, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { RadioGroup } from 'radix-ui'
import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { computeBudget } from '../core/budget'
import { MAX_FIXED_COSTS, MAX_NAME, validatePlan, type Errors, type PlanDraft } from '../core/forms'
import { centavosToInput, formatMoney } from '../core/money'
import { FREQUENCIES, type AppData, type Frequency, type Plan } from '../core/types'
import { savePlan } from '../db'
import { BackupSection } from './BackupSection'
import { PopIcon } from './PopIcon'
import { useSave, useToast } from './Toast'

const FREQUENCY_LABEL: Record<Frequency, string> = { daily: 'Every day', weekdays: 'Weekdays only', weekly: 'Weekly', monthly: 'Monthly' }
const FREQUENCY_HINT: Record<Frequency, string> = {
  daily: 'Paid every day of the semester.',
  weekdays: 'Paid Monday to Friday. Holidays are not taken out.',
  weekly: 'Paid on the start date, then every 7 days.',
  monthly: "Paid on the start date's day each month, or the last day of shorter months.",
}

const toDraft = (plan: Plan | null): PlanDraft => ({
  startDate: plan?.startDate ?? '',
  endDate: plan?.endDate ?? '',
  allowance: plan ? centavosToInput(plan.allowance) : '',
  frequency: plan?.frequency ?? 'weekly',
  fixedCosts: plan?.fixedCosts.map((c) => ({ ...c, amount: centavosToInput(c.amount) })) ?? [],
  savingsGoal: plan?.savingsGoal ? centavosToInput(plan.savingsGoal) : '',
})

export function PlanScreen({ data, today }: { data: AppData; today: string }) {
  const saved = JSON.stringify(toDraft(data.plan))
  const [draft, setDraft] = useState<PlanDraft>(() => JSON.parse(saved))
  const [errors, setErrors] = useState<Errors>({})
  const save = useSave()
  const toast = useToast()
  const dirty = JSON.stringify(draft) !== saved

  // Follow the stored plan after a save or an import.
  useEffect(() => {
    setDraft(JSON.parse(saved))
    setErrors({})
  }, [saved])

  const preview = useMemo(() => {
    const result = validatePlan(draft)
    return result.ok ? computeBudget(result.value, data.expenses, today) : null
  }, [draft, data.expenses, today])

  // Editing a field removes its error. Changing either date can fix the pair, so both clear together.
  const clear = (...fields: string[]) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !fields.includes(k))))
  const set = (change: Partial<PlanDraft>) => {
    setDraft((d) => ({ ...d, ...change }))
    clear(...Object.keys(change), ...('startDate' in change || 'endDate' in change ? ['startDate', 'endDate'] : []))
  }
  const setCost = (id: string, change: { name?: string; amount?: string }) => {
    clear(...Object.keys(change).map((k) => `fixed.${id}.${k}`))
    setDraft((d) => ({ ...d, fixedCosts: d.fixedCosts.map((c) => (c.id === id ? { ...c, ...change } : c)) }))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = validatePlan(draft)
    if (!result.ok) {
      setErrors(result.errors)
      toast('Check the highlighted fields.', 'bad')
      return
    }
    setErrors({})
    void save(() => savePlan(result.value), 'Plan saved')
  }

  return (
    <div className="space-y-4 px-4">
      <h1 className="px-1 text-[28px] font-bold">Plan</h1>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Section icon={CalendarRange} title="Semester">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts" type="date" value={draft.startDate} onChange={(startDate) => set({ startDate })} error={errors.startDate} />
            <Field label="Ends" type="date" value={draft.endDate} onChange={(endDate) => set({ endDate })} error={errors.endDate} />
          </div>
        </Section>

        <Section icon={HandCoins} title="Allowance">
          <Field label="Amount each time (₱)" money value={draft.allowance} onChange={(allowance) => set({ allowance })} error={errors.allowance} />
          <RadioGroup.Root value={draft.frequency} onValueChange={(frequency) => set({ frequency })} aria-label="How often" className="mt-3 grid grid-cols-2 gap-2">
            {FREQUENCIES.map((f) => (
              <RadioGroup.Item key={f} value={f} className="h-12 rounded-2xl bg-well font-semibold data-[state=checked]:bg-collar data-[state=checked]:text-collar-ink">
                {FREQUENCY_LABEL[f]}
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          <p className="mt-2 text-sm text-soft">{FREQUENCY_HINT[draft.frequency as Frequency]}</p>
        </Section>

        <Section icon={ReceiptText} title="Fixed costs">
          <p className="text-sm text-soft">
            Enter the total for the whole semester. For boarding at ₱2,000 a month over 5 months, enter 10,000. Don't log these again as expenses, or they'll be counted twice.
          </p>
          {draft.fixedCosts.map((cost, i) => (
            <div key={cost.id} className="mt-3 grid grid-cols-[1fr_7.5rem_auto] items-start gap-2">
              <Field label={`Fixed cost ${i + 1} name`} hideLabel placeholder="Name" maxLength={MAX_NAME} value={cost.name} onChange={(name) => setCost(cost.id, { name })} error={errors[`fixed.${cost.id}.name`]} />
              <Field label={`Fixed cost ${i + 1} semester total`} hideLabel money placeholder="₱ total" value={cost.amount} onChange={(amount) => setCost(cost.id, { amount })} error={errors[`fixed.${cost.id}.amount`]} />
              <button type="button" aria-label={`Remove ${cost.name || `fixed cost ${i + 1}`}`} onClick={() => set({ fixedCosts: draft.fixedCosts.filter((c) => c.id !== cost.id) })} className="grid size-12 place-items-center rounded-2xl text-bad">
                <Trash2 size={20} />
              </button>
            </div>
          ))}
          {draft.fixedCosts.length < MAX_FIXED_COSTS && (
            <button type="button" onClick={() => set({ fixedCosts: [...draft.fixedCosts, { id: crypto.randomUUID(), name: '', amount: '' }] })} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-tint font-bold text-accent">
              <PopIcon icon={Plus} size={20} pop={draft.fixedCosts.length} /> Add a fixed cost
            </button>
          )}
        </Section>

        <Section icon={PiggyBank} title="Savings goal">
          <Field label="Total to save this semester (₱)" money placeholder="0" value={draft.savingsGoal} onChange={(savingsGoal) => set({ savingsGoal })} error={errors.savingsGoal} />
        </Section>

        {preview && preview.status !== 'no-plan' && (
          <section aria-label="Plan summary" className="rounded-[26px] bg-card p-5 shadow-soft">
            <h2 className="text-lg font-bold">What this gives you</h2>
            <dl className="mt-2 space-y-1.5">
              <Row label={`Allowance, ${preview.payments} payment${preview.payments === 1 ? '' : 's'}`} value={formatMoney(preview.total)} />
              <Row label="Fixed costs and savings" value={formatMoney(preview.spendable - preview.total)} />
              <Row label="You can spend" value={formatMoney(preview.spendable)} strong bad={preview.spendable < 0} />
            </dl>
            {preview.spendable < 0 && (
              <p role="alert" className="mt-3 rounded-xl bg-bad-tint px-3 py-2 font-semibold text-bad">
                This plan needs {formatMoney(-preview.spendable)} more than your allowance.
              </p>
            )}
            <p className="mt-3 flex gap-2 text-sm text-soft">
              <Info size={18} className="mt-0.5 shrink-0" /> This assumes every payment arrives.
            </p>
          </section>
        )}

        <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={!dirty} className="h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink disabled:bg-well disabled:text-soft">
          {dirty ? 'Save plan' : 'No changes to save'}
        </motion.button>
      </form>
      <BackupSection data={data} />
    </div>
  )
}

export function Section({ icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section className="rounded-[26px] bg-card p-5 shadow-soft">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-2xl bg-tint text-accent">
          <PopIcon icon={icon} size={20} />
        </span>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function Row({ label, value, strong, bad }: { label: string; value: string; strong?: boolean; bad?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'border-t border-line pt-2 text-lg font-bold' : ''} ${bad ? 'text-bad' : ''}`}>
      <dt className={strong ? '' : 'text-soft'}>{label}</dt>
      <dd className="font-display font-semibold">{value}</dd>
    </div>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  type?: string
  money?: boolean
  hideLabel?: boolean
  placeholder?: string
  maxLength?: number
}

function Field({ label, value, onChange, error, type = 'text', money, hideLabel, placeholder, maxLength = 20 }: FieldProps) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-sm font-medium text-soft'}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={money ? 'decimal' : undefined}
        autoComplete="off"
        placeholder={placeholder}
        maxLength={type === 'text' ? maxLength : undefined}
        min={type === 'date' ? '2000-01-01' : undefined}
        max={type === 'date' ? '2100-12-31' : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field"
      />
      {error && <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-bad">{error}</p>}
    </div>
  )
}
