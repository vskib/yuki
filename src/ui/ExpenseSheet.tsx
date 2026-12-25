import { motion } from "motion/react";
import { RadioGroup } from "radix-ui";
import { useState, type FormEvent } from "react";
import { firstDay, isCounted } from "../core/budget";
import { isValidDate } from "../core/dates";
import { MAX_NOTE, validateExpense, type Errors } from "../core/forms";
import { centavosToInput, formatMoney } from "../core/money";
import {
  CATEGORIES,
  type AppData,
  type Expense,
  type ExpenseFields,
  type Reserve,
} from "../core/types";
import { lastWallet } from "../core/wallets";
import { addExpense, deleteExpense, updateExpense } from "../db";
import { AmountInput, Keypad } from "./AmountPad";
import { CATEGORY_STYLE } from "./categories";
import { Confirm } from "./Confirm";
import { InfoIcon } from "./icons";
import { PopIcon } from "./PopIcon";
import { SheetHeader } from "./Sheet";
import { useOnce } from "./useOnce";
import { WalletPicker } from "./wallets";

interface Props {
  expense?: Expense;
  /** A set-aside bill being paid, or a goal being bought. Saving also takes it off the list. */
  bill?: Reserve;
  /** What Yuki already understood from a chat message. */
  start?: Pick<ExpenseFields, "category" | "wallet" | "date">;
  data: AppData;
  today: string;
  onClose: () => void;
}

export function ExpenseForm({
  expense,
  bill,
  start,
  data,
  today,
  onClose,
}: Props) {
  const { expenses, plan } = data;
  const source = expense ?? bill;
  const isGoal = Boolean(bill && plan?.goals?.some((g) => g.id === bill.id));
  const [amount, setAmount] = useState(
    source ? centavosToInput(source.amount) : "",
  );
  const [category, setCategory] = useState<string>(
    (expense ?? start)?.category ?? "",
  );
  const [note, setNote] = useState(expense?.note ?? bill?.name ?? "");
  const [wallet, setWallet] = useState(
    () => (expense ?? start)?.wallet ?? lastWallet(expenses),
  );
  // Until a date is picked, a new expense follows "today", even across midnight.
  const [pickedDate, setPickedDate] = useState<string | null>(
    expense?.date ?? (start && start.date !== today ? start.date : null),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);
  const once = useOnce();
  const date = pickedDate ?? today;

  /** Removes a field's error as soon as it is changed. */
  const clear = (field: string) => setErrors(({ [field]: _, ...rest }) => rest);
  const changeAmount = (value: string) => {
    setAmount(value);
    clear("amount");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateExpense({ amount, category, note, date, wallet });
    if (!result.ok) return setErrors(result.errors);
    if (expense)
      void once(
        () => updateExpense(expense.id, result.value),
        "Expense updated",
        onClose,
      );
    else
      void once(
        () => addExpense(result.value, bill?.id),
        isGoal
          ? "Enjoy it! Goal finished"
          : bill
            ? "Bill paid"
            : "Expense added",
        onClose,
      );
  };

  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader
        title={
          expense
            ? "Edit expense"
            : isGoal
              ? "Buy your goal"
              : bill
                ? "Pay a bill"
                : "Add expense"
        }
        onDelete={expense && (() => setConfirming(true))}
        deleteLabel="Delete expense"
      />
      <AmountInput
        value={amount}
        onChange={changeAmount}
        error={errors.amount}
      />

      <RadioGroup.Root
        value={category}
        onValueChange={(value) => {
          setCategory(value);
          clear("category");
        }}
        aria-label="Category"
        className="mt-3 grid grid-cols-4 gap-2"
      >
        {CATEGORIES.map((name) => {
          const { icon, color } = CATEGORY_STYLE[name];
          const on = category === name;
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
          );
        })}
      </RadioGroup.Root>
      {errors.category && (
        <p className="mt-1.5 text-sm font-semibold text-bad">
          {errors.category}
        </p>
      )}

      <h3 className="mt-3 mb-1.5 text-sm font-bold">Paid from</h3>
      <WalletPicker label="Paid from" value={wallet} onChange={setWallet} />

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
          onChange={(e) => {
            setPickedDate(e.target.value);
            clear("date");
          }}
          className="field w-40"
        />
      </div>
      {errors.date && (
        <p className="mt-1.5 text-sm font-semibold text-bad">{errors.date}</p>
      )}
      {firstDay(data) !== null &&
        isValidDate(date) &&
        !isCounted(date, data) && (
          <p className="mt-2 flex gap-2 text-sm text-soft">
            <InfoIcon size={18} className="mt-0.5 shrink-0" /> This date is
            before the first money you added. The expense is kept but not
            counted in your budget.
          </p>
        )}

      <Keypad value={amount} onChange={changeAmount} />
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        className="mt-3 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
      >
        {expense
          ? "Save changes"
          : isGoal
            ? "I bought it"
            : bill
              ? "Mark as paid"
              : "Add expense"}
      </motion.button>

      {expense && (
        <Confirm
          open={confirming}
          title="Delete this expense?"
          action="Delete"
          onCancel={() => setConfirming(false)}
          onConfirm={() =>
            void once(
              () => deleteExpense(expense.id),
              "Expense deleted",
              onClose,
            )
          }
        >
          {formatMoney(expense.amount)} for {expense.note || expense.category}{" "}
          will be removed. You can't undo this.
        </Confirm>
      )}
    </form>
  );
}
