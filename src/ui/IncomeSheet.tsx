import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { computeBudget, sum } from "../core/budget";
import { formatDay } from "../core/dates";
import { MAX_NOTE, validateIncome, type Errors } from "../core/forms";
import { centavosToInput, formatMoney } from "../core/money";
import type { AppData, Income, Reserve, Wallet } from "../core/types";
import { heldForUtang } from "../core/utang";
import { addIncome, deleteIncome, updateIncome } from "../db";
import { AmountInput, Keypad } from "./AmountPad";
import { Confirm } from "./Confirm";
import { SheetHeader } from "./Sheet";
import { useOnce } from "./useOnce";
import { WalletPicker } from "./wallets";

interface Props {
  income?: Income;
  /** Expected money that has now arrived. */
  waiting?: Reserve;
  data: AppData;
  today: string;
  onClose: () => void;
}

export function IncomeForm({ income, waiting, data, today, onClose }: Props) {
  const source = income ?? waiting;
  const [amount, setAmount] = useState(
    source ? centavosToInput(source.amount) : "",
  );
  const [note, setNote] = useState(income?.note ?? waiting?.name ?? "");
  const [wallet, setWallet] = useState<Wallet>(
    income?.wallet ?? data.incomes[0]?.wallet ?? "Cash",
  );
  const [pickedDate, setPickedDate] = useState<string | null>(
    income?.date ?? null,
  );
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);
  const once = useOnce();
  const date = pickedDate ?? today;

  const clear = (field: string) => setErrors(({ [field]: _, ...rest }) => rest);
  const changeAmount = (value: string) => {
    setAmount(value);
    clear("amount");
  };

  const fields = validateIncome({ amount, note, date, wallet }, today);
  const after: AppData | null =
    !income && fields.ok
      ? {
          ...data,
          incomes: [
            ...data.incomes,
            // Newer than everything else, as it will be once it is added.
            {
              ...fields.value,
              id: "preview",
              createdAt: Number.MAX_SAFE_INTEGER,
            },
          ],
        }
      : null;
  const preview = after && computeBudget(after, today);
  const held = heldForUtang(data, today);
  const nowHeld = after && heldForUtang(after, today);
  const keptFor = (data.plan?.utang ?? [])
    .map(({ id, name }) => ({
      name,
      amount: (nowHeld?.get(id) ?? 0) - (held.get(id) ?? 0),
    }))
    .filter((u) => u.amount > 0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!fields.ok) return setErrors(fields.errors);
    if (income)
      void once(
        () => updateIncome(income.id, fields.value),
        "Money updated",
        onClose,
      );
    else
      void once(
        () => addIncome(fields.value, waiting?.id),
        "Money added",
        onClose,
      );
  };

  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader
        title={income ? "Edit money" : "Add money"}
        onDelete={income && (() => setConfirming(true))}
        deleteLabel="Delete money"
      />
      <AmountInput
        value={amount}
        onChange={changeAmount}
        error={errors.amount}
      />

      <h3 className="mt-3 mb-1.5 text-sm font-bold">Goes into</h3>
      <WalletPicker label="Goes into" value={wallet} onChange={setWallet} />

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <input
          aria-label="Note (optional)"
          placeholder="Note, like 1st give"
          value={note}
          maxLength={MAX_NOTE}
          onChange={(e) => setNote(e.target.value)}
          className="field min-w-0"
        />
        <input
          type="date"
          aria-label="Date it arrived"
          value={date}
          min="2000-01-01"
          max={today}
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

      {!income && (
        <p
          className="mt-3 min-h-6 text-center font-semibold text-accent"
          aria-live="polite"
        >
          {preview?.status === "active" &&
            preview.dailyLimit > 0 &&
            `About ${formatMoney(preview.dailyLimit)} ${preview.daysLeft === 1 ? "for today, the last day" : `a day until ${formatDay(preview.until, "short")}`}`}
        </p>
      )}

      {keptFor.length > 0 && (
        <p className="text-center text-sm text-soft">
          {formatMoney(sum(keptFor))} of this is held to pay back{" "}
          {keptFor.map((u) => u.name).join(", ")}.
        </p>
      )}

      <Keypad value={amount} onChange={changeAmount} />
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        className="mt-3 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
      >
        {income ? "Save changes" : "Add money"}
      </motion.button>

      {income && (
        <Confirm
          open={confirming}
          title="Delete this money?"
          action="Delete"
          onCancel={() => setConfirming(false)}
          onConfirm={() =>
            void once(() => deleteIncome(income.id), "Money deleted", onClose)
          }
        >
          {formatMoney(income.amount)} will be taken out of your budget. You
          can't undo this.
        </Confirm>
      )}
    </form>
  );
}
