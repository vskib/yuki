import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { computeBudget } from "../core/budget";
import type { PaymentStart, UtangStart } from "../core/chat";
import { formatDay } from "../core/dates";
import { MAX_NAME, type Errors } from "../core/forms";
import { centavosToInput, formatMoney } from "../core/money";
import {
  EMPTY_PLAN,
  type AppData,
  type Utang as UtangRecord,
  type Wallet,
} from "../core/types";
import {
  heldForUtang,
  owedOn,
  utangTotals,
  validatePayment,
  validateUtang,
} from "../core/utang";
import { lastWallet } from "../core/wallets";
import {
  addUtang,
  payUtang,
  removePayment,
  removeUtang,
  writeOffUtang,
} from "../db";
import { AmountInput, Keypad } from "./AmountPad";
import { Confirm } from "./Confirm";
import { AddIcon, DeleteIcon, UtangIcon } from "./icons";
import { PopIcon } from "./PopIcon";
import { Section } from "./Section";
import { SheetHeader } from "./Sheet";
import { useOnce } from "./useOnce";
import { WalletPicker } from "./wallets";

type Kind = UtangRecord["kind"];

const mainButton =
  "mt-3 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink";
const softButton =
  "flex h-12 items-center justify-center gap-2 rounded-2xl bg-tint font-bold text-accent";

const title = ({ kind, name }: UtangRecord) =>
  kind === "borrowed" ? `You owe ${name}` : `${name} owes you`;

export function UtangSection({
  data,
  today,
  onAdd,
  onOpen,
}: {
  data: AppData;
  today: string;
  onAdd: (kind: Kind) => void;
  onOpen: (utang: UtangRecord) => void;
}) {
  const [showSettled, setShowSettled] = useState(false);
  const list = data.plan?.utang ?? [];
  const open = list.filter((u) => owedOn(u) > 0);
  const settled = list.filter((u) => owedOn(u) === 0);
  const { owe, owed } = utangTotals(data.plan);
  const held = heldForUtang(data, today);

  return (
    <Section id="utang" icon={UtangIcon} title="Utang">
      <p className="text-sm text-soft">
        Money you borrowed or lent. It isn't counted as spending. What you owe
        is held back from the next money you add.
      </p>
      {open.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {[
            ["You owe", owe],
            ["Owed to you", owed],
          ].map(([label, amount]) => (
            <div key={label} className="min-w-0 rounded-2xl bg-well p-3">
              <dt className="text-sm text-soft">{label}</dt>
              <dd className="font-display font-bold break-words">
                {formatMoney(Number(amount))}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <ul className="mt-1">
        {[...open, ...(showSettled ? settled : [])].map((u) => {
          const left = owedOn(u);
          const kept = held.get(u.id) ?? 0;
          return (
            <li key={u.id} className="border-line not-first:border-t">
              <button
                type="button"
                onClick={() => onOpen(u)}
                className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {title(u)}
                  </span>
                  <span className="block text-sm text-soft">
                    {left === 0
                      ? "Settled"
                      : kept > 0
                        ? `${formatMoney(kept)} held back so far`
                        : `Since ${formatDay(u.date, "short")}`}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-display text-lg font-bold">
                    {formatMoney(left || u.amount)}
                  </span>
                  {left > 0 && (
                    <span className="mt-0.5 inline-block rounded-full bg-tint px-3 py-1 text-sm font-bold text-accent">
                      {u.kind === "borrowed" ? "Pay back" : "Got it back"}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {settled.length > 0 && (
        <button
          type="button"
          onClick={() => setShowSettled(!showSettled)}
          className="h-11 w-full font-semibold text-accent"
        >
          {showSettled ? "Hide" : "Show"} settled ({settled.length})
        </button>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(["borrowed", "lent"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => onAdd(kind)}
            className={softButton}
          >
            <PopIcon icon={AddIcon} size={20} pop={list.length} /> I {kind}
          </button>
        ))}
      </div>
    </Section>
  );
}

export function NewUtangForm({
  start,
  data,
  today,
  onSaved,
}: {
  start: Pick<UtangStart, "kind"> & Partial<UtangStart>;
  data: AppData;
  today: string;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState(start.kind);
  const [amount, setAmount] = useState(
    start.amount ? centavosToInput(start.amount) : "",
  );
  const [name, setName] = useState(start.name ?? "");
  const [wallet, setWallet] = useState<Wallet>(
    start.wallet ?? lastWallet(data.expenses),
  );
  const [pickedDate, setPickedDate] = useState(start.date ?? null);
  const [before, setBefore] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const once = useOnce();
  const date = pickedDate ?? today;
  const borrowed = kind === "borrowed";

  const fields = validateUtang(
    { kind, name, amount, date, wallet, before },
    today,
  );
  // Shown as soon as there is an amount, even before a name.
  const sample = validateUtang(
    { kind, name: "-", amount, date, wallet, before },
    today,
  );
  const plan = data.plan ?? EMPTY_PLAN;
  const preview =
    sample.ok &&
    computeBudget(
      {
        ...data,
        plan: {
          ...plan,
          utang: [
            ...(plan.utang ?? []),
            {
              ...sample.value,
              id: "preview",
              createdAt: Number.MAX_SAFE_INTEGER,
              payments: [],
            },
          ],
        },
      },
      today,
    );

  const clear = (field: string) => setErrors(({ [field]: _, ...rest }) => rest);
  const changeAmount = (value: string) => {
    setAmount(value);
    clear("amount");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!fields.ok) return setErrors(fields.errors);
    void once(() => addUtang(fields.value), "Utang added", onSaved);
  };

  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader title="New utang" />
      <div
        role="group"
        aria-label="Who owes"
        className="mt-3 grid grid-cols-2 gap-2"
      >
        {(["borrowed", "lent"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className="h-11 rounded-full bg-well font-semibold aria-pressed:bg-collar aria-pressed:text-collar-ink"
          >
            I {k}
          </button>
        ))}
      </div>
      <AmountInput
        value={amount}
        onChange={changeAmount}
        error={errors.amount}
      />
      <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
        <input
          aria-label={borrowed ? "Who lent it to you?" : "Who borrowed it?"}
          placeholder={borrowed ? "From who?" : "To who?"}
          maxLength={MAX_NAME}
          autoComplete="off"
          value={name}
          aria-invalid={Boolean(errors.name)}
          onChange={(e) => {
            setName(e.target.value);
            clear("name");
          }}
          className="field min-w-0"
        />
        <DateInput
          value={date}
          today={today}
          bad={Boolean(errors.date)}
          onChange={(value) => {
            setPickedDate(value);
            clear("date");
          }}
        />
      </div>
      <Problem text={errors.name ?? errors.date} />
      {!before && (
        <>
          <h3 className="mt-3 mb-1.5 text-sm font-bold">
            {borrowed ? "Goes into" : "Comes from"}
          </h3>
          <WalletPicker
            label={borrowed ? "Goes into" : "Comes from"}
            value={wallet}
            onChange={setWallet}
          />
        </>
      )}
      <label className="mt-2 flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={before}
          onChange={(e) => setBefore(e.target.checked)}
          className="size-5 shrink-0 accent-accent"
        />
        <span>
          <span className="block font-semibold">Older utang</span>
          <span className="block text-soft">
            My wallets are already right without it.
          </span>
        </span>
      </label>
      <p
        className="mt-1 min-h-6 text-center font-semibold text-accent"
        aria-live="polite"
      >
        {preview &&
          !before &&
          preview.status === "active" &&
          preview.dailyLimit > 0 &&
          `About ${formatMoney(preview.dailyLimit)} ${preview.daysLeft === 1 ? "for today, the last day" : `a day until ${formatDay(preview.until, "short")}`}`}
      </p>
      <Keypad value={amount} onChange={changeAmount} />
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        className={mainButton}
      >
        Add utang
      </motion.button>
    </form>
  );
}

/** Pays an utang, in full or in part, and undoes what was recorded by mistake. */
export function UtangForm({
  utang,
  start,
  today,
  onSaved,
}: {
  utang: UtangRecord;
  start?: PaymentStart;
  today: string;
  onSaved: () => void;
}) {
  const left = owedOn(utang);
  const borrowed = utang.kind === "borrowed";
  const [amount, setAmount] = useState(centavosToInput(start?.amount ?? left));
  const [wallet, setWallet] = useState<Wallet>(
    start?.wallet ?? utang.wallet ?? "Cash",
  );
  const [pickedDate, setPickedDate] = useState(start?.date ?? null);
  const [errors, setErrors] = useState<Errors>({});
  const [asking, setAsking] = useState<"delete" | "close">();
  const once = useOnce();
  const date = pickedDate ?? today;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const fields = validatePayment({ amount, date, wallet }, utang, today);
    if (!fields.ok) return setErrors(fields.errors);
    void once(
      () => payUtang(utang.id, fields.value),
      fields.value.amount === left ? "Settled" : "Payment added",
      onSaved,
    );
  };
  const changeAmount = (value: string) => {
    setAmount(value);
    setErrors({});
  };
  const closeLabel = borrowed ? "I don't have to pay it" : "Not coming back";

  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader
        title={title(utang)}
        onDelete={() => setAsking("delete")}
        deleteLabel="Delete utang"
      />
      <p className="mt-1 text-sm text-soft">
        {left === 0
          ? `Settled. It was ${formatMoney(utang.amount)}`
          : left === utang.amount
            ? formatMoney(left)
            : `${formatMoney(left)} left of ${formatMoney(utang.amount)}`}
        , since {formatDay(utang.date, "short")}
      </p>
      {utang.payments.length > 0 && (
        <ul className="mt-2">
          {utang.payments.map((p) => (
            <li
              key={p.id}
              className="flex min-h-12 items-center gap-2 border-line text-sm not-first:border-t"
            >
              <span className="min-w-0 flex-1">
                Paid {formatDay(p.date, "short")}{" "}
                <span className="text-soft">{p.wallet}</span>
              </span>
              <span className="font-display font-bold">
                {formatMoney(p.amount)}
              </span>
              <button
                type="button"
                aria-label={`Undo payment of ${formatMoney(p.amount)}`}
                onClick={() =>
                  void once(
                    () => removePayment(utang.id, p.id),
                    "Payment undone",
                  )
                }
                className="grid size-11 place-items-center rounded-full text-bad"
              >
                <DeleteIcon size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {left > 0 && (
        <>
          <AmountInput
            value={amount}
            onChange={changeAmount}
            error={errors.amount}
          />
          <h3 className="mt-3 mb-1.5 text-sm font-bold">
            {borrowed ? "Paid from" : "Goes into"}
          </h3>
          <WalletPicker
            label={borrowed ? "Paid from" : "Goes into"}
            value={wallet}
            onChange={setWallet}
          />
          <div className="mt-3 flex items-center justify-between gap-3 font-bold">
            Paid on
            <DateInput
              value={date}
              today={today}
              bad={Boolean(errors.date)}
              onChange={(value) => {
                setPickedDate(value);
                setErrors({});
              }}
            />
          </div>
          <Problem text={errors.date} />
          <Keypad value={amount} onChange={changeAmount} />
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            className={mainButton}
          >
            {borrowed ? "Pay back" : "Got it back"}
          </motion.button>
          <button
            type="button"
            onClick={() => setAsking("close")}
            className="mt-1 h-11 w-full font-semibold text-accent"
          >
            {closeLabel}
          </button>
        </>
      )}
      <Confirm
        open={asking === "delete"}
        title="Delete this utang?"
        action="Delete"
        onCancel={() => setAsking(undefined)}
        onConfirm={() =>
          void once(() => removeUtang(utang.id), "Utang deleted", onSaved)
        }
      >
        Only for one added by mistake. What it moved in or out of your wallets
        is undone too.
      </Confirm>
      <Confirm
        open={asking === "close"}
        title={`${closeLabel}?`}
        action="Close it"
        onCancel={() => setAsking(undefined)}
        onConfirm={() =>
          void once(() => writeOffUtang(utang.id), "Utang closed", onSaved)
        }
      >
        {!utang.wallet
          ? borrowed
            ? "It will be closed. Anything held back for it goes back to your budget."
            : "It will be closed. Your wallets and budget stay the same."
          : borrowed
            ? `The ${formatMoney(left)} becomes your own money and is no longer held back.`
            : `The ${formatMoney(left)} is logged as spending on ${formatDay(utang.date, "short")}.${utang.date < today ? " Today's amount stays the same." : ""}`}
      </Confirm>
    </form>
  );
}

const Problem = ({ text }: { text?: string }) =>
  text ? <p className="mt-1.5 text-sm font-semibold text-bad">{text}</p> : null;

const DateInput = ({
  value,
  today,
  bad,
  onChange,
}: {
  value: string;
  today: string;
  bad: boolean;
  onChange: (value: string) => void;
}) => (
  <input
    type="date"
    aria-label="Date"
    value={value}
    min="2000-01-01"
    max={today}
    aria-invalid={bad}
    onChange={(e) => onChange(e.target.value)}
    className="field !w-40"
  />
);
