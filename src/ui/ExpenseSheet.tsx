import { Delete, Info, Trash2, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Dialog, RadioGroup } from 'radix-ui'
import { useRef, useState, type FormEvent } from 'react'
import { isCounted } from '../core/budget'
import { isValidDate } from '../core/dates'
import { MAX_NOTE, validateExpense, type Errors } from '../core/forms'
import { pressKey } from '../core/keypad'
import { centavosToInput, formatMoney } from '../core/money'
import { CATEGORIES, type Expense, type Plan } from '../core/types'
import { addExpense, deleteExpense, updateExpense } from '../db'
import { CATEGORY_STYLE } from './categories'
import { Confirm } from './Confirm'
import { PopIcon } from './PopIcon'
import { useSave } from './Toast'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']

interface Props {
  open: boolean
  expense: Expense | null
  plan: Plan | null
  today: string
  onClose: () => void
}

export function ExpenseSheet({ open, onClose, ...form }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            document.getElementById('amount')?.focus()
          }}
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[96dvh] max-w-md overflow-y-auto rounded-t-[32px] bg-card px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)] outline-none data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in"
        >
          <ExpenseForm {...form} onClose={onClose} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function ExpenseForm({ expense, plan, today, onClose }: Omit<Props, 'open'>) {
  const [amount, setAmount] = useState(expense ? centavosToInput(expense.amount) : '')
  const [category, setCategory] = useState<string>(expense?.category ?? '')
  const [note, setNote] = useState(expense?.note ?? '')
  // Until a date is picked, a new expense follows "today", even across midnight.
  const [pickedDate, setPickedDate] = useState<string | null>(expense?.date ?? null)
  const [errors, setErrors] = useState<Errors>({})
  const [confirming, setConfirming] = useState(false)
  const busy = useRef(false)
  const save = useSave()
  const date = pickedDate ?? today

  /** Ignores repeat taps while a write is running, so one tap can never save twice. */
  const once = async (work: () => Promise<unknown>, done: string) => {
    if (busy.current) return
    busy.current = true
    if (await save(work, done)) onClose()
    else busy.current = false
  }

  /** Removes a field's error as soon as it is changed. */
  const clear = (field: string) => setErrors(({ [field]: _, ...rest }) => rest)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = validateExpense({ amount, category, note, date })
    if (!result.ok) return setErrors(result.errors)
    void once(
      () => (expense ? updateExpense(expense.id, result.value) : addExpense(result.value)),
      expense ? 'Expense updated' : 'Expense added',
    )
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex items-center justify-between">
        <Dialog.Close aria-label="Close" className="grid size-11 place-items-center rounded-full bg-well">
          <X size={20} />
        </Dialog.Close>
        <Dialog.Title className="text-lg font-bold">{expense ? 'Edit expense' : 'Add expense'}</Dialog.Title>
        {expense ? (
          <button type="button" aria-label="Delete expense" onClick={() => setConfirming(true)} className="grid size-11 place-items-center rounded-full bg-bad-tint text-bad">
            <Trash2 size={20} />
          </button>
        ) : (
          <span className="size-11" />
        )}
      </div>

      <label className="mt-2 flex items-center justify-center gap-1 font-display text-5xl font-bold">
        <span aria-hidden className="text-3xl text-soft">₱</span>
        <span className="sr-only">Amount in pesos</span>
        {/* inputMode none: the keypad below replaces the phone keyboard, but a real keyboard still works. */}
        <input
          id="amount"
          value={amount}
          onChange={(e) => { setAmount(e.target.value); clear('amount') }}
          inputMode="none"
          autoComplete="off"
          placeholder="0"
          maxLength={16}
          aria-invalid={Boolean(errors.amount)}
          aria-describedby="amount-error"
          style={{ width: `${Math.max(1, amount.length) * 0.62 + 0.2}em` }}
          className="h-16 max-w-[80%] bg-transparent text-5xl outline-none placeholder:text-soft/50"
        />
      </label>
      <p id="amount-error" className="text-center text-sm font-semibold text-bad">{errors.amount}</p>

      <RadioGroup.Root value={category} onValueChange={(value) => { setCategory(value); clear('category') }} aria-label="Category" className="mt-3 grid grid-cols-4 gap-2">
        {CATEGORIES.map((name) => {
          const { icon, color } = CATEGORY_STYLE[name]
          const on = category === name
          return (
            <RadioGroup.Item
              key={name}
              value={name}
              className="flex h-[70px] flex-col items-center justify-center gap-1 rounded-2xl bg-well text-xs font-semibold transition-colors data-[state=checked]:text-white"
              style={on ? { background: color } : undefined}
            >
              <PopIcon icon={icon} pop={on} />
              {name}
            </RadioGroup.Item>
          )
        })}
      </RadioGroup.Root>
      {errors.category && <p className="mt-1.5 text-sm font-semibold text-bad">{errors.category}</p>}

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <input
          aria-label="Note (optional)"
          placeholder="Note (optional)"
          value={note}
          maxLength={MAX_NOTE}
          onChange={(e) => setNote(e.target.value)}
          className="field min-w-0"
        />
        <input
          type="date"
          aria-label="Date"
          value={date}
          min="2000-01-01"
          max="2100-12-31"
          aria-invalid={Boolean(errors.date)}
          onChange={(e) => { setPickedDate(e.target.value); clear('date') }}
          className="field w-40"
        />
      </div>
      {errors.date && <p className="mt-1.5 text-sm font-semibold text-bad">{errors.date}</p>}
      {plan && isValidDate(date) && !isCounted(date, plan) && (
        <p className="mt-2 flex gap-2 text-sm text-soft">
          <Info size={18} className="mt-0.5 shrink-0" /> This date is before your first allowance. The expense is kept but not counted in your budget.
        </p>
      )}

      <div className="mt-3 grid grid-cols-3 gap-1.5" role="group" aria-label="Keypad">
        {KEYS.map((key) => (
          <motion.button
            key={key}
            type="button"
            whileTap={{ scale: 0.88 }}
            aria-label={key === 'back' ? 'Delete last digit' : key === '.' ? 'Decimal point' : key}
            onClick={() => { setAmount((text) => pressKey(text, key)); clear('amount') }}
            className="grid h-[50px] place-items-center rounded-2xl bg-well font-display text-2xl font-semibold"
          >
            {key === 'back' ? <Delete size={24} /> : key}
          </motion.button>
        ))}
      </div>

      <motion.button whileTap={{ scale: 0.97 }} type="submit" className="mt-3 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink">
        {expense ? 'Save changes' : 'Add expense'}
      </motion.button>

      {expense && (
        <Confirm
          open={confirming}
          title="Delete this expense?"
          action="Delete"
          onCancel={() => setConfirming(false)}
          onConfirm={() => void once(() => deleteExpense(expense.id), 'Expense deleted')}
        >
          {formatMoney(expense.amount)} for {expense.note || expense.category} will be removed. You can't undo this.
        </Confirm>
      )}
    </form>
  )
}
