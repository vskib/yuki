import { HandCoins, Info, PiggyBank, Plus, ReceiptText, Trash2, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { RadioGroup } from 'radix-ui'
import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { computeBudget } from '../core/budget'
import { formatDay } from '../core/dates'
import { MAX_FIXED_COSTS, MAX_NAME, validatePlan, type Errors, type PlanDraft } from '../core/forms'
import { centavosToInput, formatMoney } from '../core/money'
import { FREQUENCIES, type AppData, type Frequency, type Plan } from '../core/types'
import { savePlan } from '../db'
import { BackupSection } from './BackupSection'
import { PopIcon } from './PopIcon'
import { useSave, useToast } from './Toast'

const FREQUENCY_LABEL: Record<Frequency, string> = { daily: 'Every day', weekdays: 'Weekdays only', weekly: 'Weekly', monthly: 'Monthly' }
const FREQUENCY_HINT: Record<Frequency, string> = {
  daily: 'Each day has its own budget. Leftovers do not carry over.',
  weekdays: "Monday to Friday. Friday's allowance also covers the weekend. Holidays are not skipped.",
  weekly: 'Every 7 days from the date above.',
  monthly: 'The same day each month, or the last day of shorter months.',
}

const toDraft = (plan: Plan | null): PlanDraft => ({
  startDate: plan?.startDate ?? '',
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

  const checked = useMemo(() => validatePlan(draft), [draft])
  const preview = checked.ok ? computeBudget(checked.value, data.expenses, today) : null
  const savings = checked.ok ? checked.value.savingsGoal : 0

  // Editing a field removes its error.
  const clear = (...fields: string[]) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !fields.includes(k))))
  const set = (change: Partial<PlanDraft>) => {
    setDraft((d) => ({ ...d, ...change }))
    clear(...Object.keys(change))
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
        <Section icon={HandCoins} title="Allowance">
          <div className="space-y-3">
            <Field label="Amount each time (₱)" money value={draft.allowance} onChange={(allowance) => set({ allowance })} error={errors.allowance} />
            <Field label="A day you get it (your last or next one)" type="date" value={draft.startDate} onChange={(startDate) => set({ startDate })} error={errors.startDate} />
          </div>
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
            Taken out of every allowance. If boarding is ₱2,000 a month and you get your allowance weekly, enter about 500. Don't log these again as expenses, or they'll be counted twice.
          </p>
          {draft.fixedCosts.map((cost, i) => (
            <div key={cost.id} className="mt-3 grid grid-cols-[1fr_7.5rem_auto] items-start gap-2">
              <Field label={`Fixed cost ${i + 1} name`} hideLabel placeholder="Name" maxLength={MAX_NAME} value={cost.name} onChange={(name) => setCost(cost.id, { name })} error={errors[`fixed.${cost.id}.name`]} />
              <Field label={`Fixed cost ${i + 1} amount`} hideLabel money placeholder="₱ amount" value={cost.amount} onChange={(amount) => setCost(cost.id, { amount })} error={errors[`fixed.${cost.id}.amount`]} />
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

        <Section icon={PiggyBank} title="Savings">
          <Field label="Set aside from each allowance (₱)" money placeholder="0" value={draft.savingsGoal} onChange={(savingsGoal) => set({ savingsGoal })} error={errors.savingsGoal} />
        </Section>

        {preview && preview.status !== 'no-plan' && (
          <section aria-label="Plan summary" className="rounded-[26px] bg-card p-5 shadow-soft">
            <h2 className="text-lg font-bold">What this gives you</h2>
            <dl className="mt-2 space-y-1.5">
              <Row label="Each allowance" value={formatMoney(preview.spendable + preview.fixedTotal + savings)} />
              <Row label="Fixed costs and savings" value={formatMoney(-preview.fixedTotal - savings)} />
              <Row label="You can spend" value={formatMoney(preview.spendable)} bad={preview.spendable < 0} />
              {preview.spendable >= 0 && (
                <Row label={preview.periodDays === 1 ? 'A day' : `A day, over ${preview.periodDays} days`} value={formatMoney(Math.floor(preview.spendable / preview.periodDays))} strong />
              )}
            </dl>
            {preview.spendable < 0 && (
              <p role="alert" className="mt-3 rounded-xl bg-bad-tint px-3 py-2 font-semibold text-bad">
                This plan needs {formatMoney(-preview.spendable)} more than your allowance.
              </p>
            )}
            <p className="mt-3 flex gap-2 text-sm text-soft">
              <Info size={18} className="mt-0.5 shrink-0" /> This assumes your allowance arrives on time. The next one is on {formatDay(preview.nextAllowance)}.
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
