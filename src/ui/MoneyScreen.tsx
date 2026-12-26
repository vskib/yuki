import { motion } from "motion/react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { sum } from "../core/budget";
import { formatDay } from "../core/dates";
import { dueSays } from "../core/due";
import {
  MAX_NAME,
  MAX_RESERVES,
  validateReserve,
  validateSavings,
  validateUntil,
  type Errors,
} from "../core/forms";
import { moneySays } from "../core/guide";
import { centavosToInput, formatMoney } from "../core/money";
import {
  EMPTY_PLAN,
  WALLETS,
  type AppData,
  type Goal,
  type Income,
  type Reserve,
  type Utang,
  type Wallet,
} from "../core/types";
import { walletBalances } from "../core/wallets";
import {
  addReserve,
  deleteTransfer,
  removeReserve,
  setPlan,
  type ReserveList,
} from "../db";
import { FitText } from "./FitText";
import { Goals } from "./Goals";
import { Guide } from "./Guide";
import {
  AddIcon,
  BillIcon,
  CalendarIcon,
  CashIcon,
  CheckIcon,
  DeleteIcon,
  MoveIcon,
  SavingsIcon,
  WaitingIcon,
  WalletIcon,
  type Icon,
} from "./icons";
import { PopIcon } from "./PopIcon";
import { Section } from "./Section";
import { UntilPicker } from "./UntilPicker";
import { useOnce } from "./useOnce";
import { UtangSection } from "./Utang";
import { WalletBadge } from "./wallets";

interface Props {
  /** The page stays loaded behind the other tabs, but Yuki is only there when it is seen. */
  shown: boolean;
  data: AppData;
  today: string;
  onAddMoney: () => void;
  onEditMoney: (income: Income) => void;
  onArrived: (waiting: Reserve) => void;
  onPay: (bill: Reserve) => void;
  onDue: (bill: Reserve) => void;
  onWallet: (wallet: Wallet) => void;
  onTransfer: () => void;
  onGoal: (goal?: Goal) => void;
  onNewUtang: (kind: Utang["kind"]) => void;
  onUtang: (utang: Utang) => void;
}

const wideButton =
  "mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-tint font-bold text-accent";
const SHORT_LIST = 5;

export function MoneyScreen({
  shown,
  data,
  today,
  onAddMoney,
  onEditMoney,
  onArrived,
  onPay,
  onDue,
  onWallet,
  onTransfer,
  onGoal,
  onNewUtang,
  onUtang,
}: Props) {
  const plan = data.plan ?? EMPTY_PLAN;
  const [all, setAll] = useState(false);
  const tip = shown ? moneySays(data, today) : null;

  return (
    <div className="space-y-4 px-4">
      <h1 className="px-1 text-[28px] font-bold">Money</h1>
      {tip && <Guide tip={tip} />}

      <Wallets
        data={data}
        today={today}
        onWallet={onWallet}
        onTransfer={onTransfer}
      />

      <Section icon={CashIcon} title="Money you got">
        {data.incomes.length === 0 && (
          <p className="text-soft">
            Add money on the day it reaches you, in any amount. Leftovers carry
            over.
          </p>
        )}
        <ul>
          {data.incomes.slice(0, all ? undefined : SHORT_LIST).map((income) => (
            <li key={income.id} className="border-line not-first:border-t">
              <button
                type="button"
                onClick={() => onEditMoney(income)}
                className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {income.note || "Money"}
                  </span>
                  <span className="block text-sm text-soft">
                    {formatDay(income.date, "short")}, {income.wallet}
                  </span>
                </span>
                <span className="font-display text-lg font-bold text-good">
                  +{formatMoney(income.amount)}
                </span>
                <span className="sr-only">Edit</span>
              </button>
            </li>
          ))}
        </ul>
        {!all && data.incomes.length > SHORT_LIST && (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="h-11 w-full font-semibold text-accent"
          >
            Show all {data.incomes.length}
          </button>
        )}
        <button type="button" onClick={onAddMoney} className={wideButton}>
          <PopIcon icon={AddIcon} size={20} pop={data.incomes.length} /> Add
          money
        </button>
      </Section>

      <Section icon={CalendarIcon} title="Make it last until">
        <UntilEditor until={plan.until} today={today} />
      </Section>

      <Reserves
        list="waiting"
        items={plan.waiting}
        icon={WaitingIcon}
        title="Still waiting for"
        placeholder="2nd give"
        action="Arrived"
        onAction={onArrived}
      >
        Money you expect but don't know when. It isn't counted until you tap
        Arrived.
      </Reserves>

      <Reserves
        list="setAside"
        items={plan.setAside}
        icon={BillIcon}
        title="Bills to set aside"
        placeholder="Boarding"
        action="Paid"
        onAction={onPay}
        today={today}
        onDue={onDue}
      >
        Held back from your daily amount. Tap Paid instead of adding an expense,
        so it's never counted twice.
      </Reserves>

      <UtangSection
        data={data}
        today={today}
        onAdd={onNewUtang}
        onOpen={onUtang}
      />

      <Goals goals={plan.goals ?? []} onOpen={onGoal} onBuy={onPay} />
      <Savings saved={plan.savings} />
    </div>
  );
}

function Wallets({
  data,
  today,
  onWallet,
  onTransfer,
}: Pick<Props, "data" | "today" | "onWallet" | "onTransfer">) {
  const balances = walletBalances(data, today);
  const total = WALLETS.reduce((t, w) => t + balances[w], 0);
  const once = useOnce();
  return (
    <Section icon={WalletIcon} title="Your wallets">
      <p className="font-display text-3xl font-bold">{formatMoney(total)}</p>
      <p className="text-sm text-soft">
        Total, including money you set aside. Tap a wallet to enter what it
        really has.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {WALLETS.map((wallet) => (
          <motion.button
            key={wallet}
            type="button"
            data-wallet={wallet}
            whileTap={{ scale: 0.97 }}
            onClick={() => onWallet(wallet)}
            className="flex min-h-28 min-w-0 flex-col justify-between gap-3 rounded-[18px] border border-line bg-white p-3 text-left dark:bg-black"
          >
            <span className="flex items-center gap-2 font-semibold">
              <WalletBadge wallet={wallet} small /> {wallet}
            </span>
            <span className="block w-full">
              {balances[wallet] < 0 && (
                <span className="block text-sm text-bad">Below zero</span>
              )}
              <FitText
                as="span"
                text={formatMoney(balances[wallet])}
                max={22}
                min={13}
                className="block leading-tight font-display font-bold break-words"
              />
            </span>
          </motion.button>
        ))}
      </div>
      <button type="button" onClick={onTransfer} className={wideButton}>
        <PopIcon icon={MoveIcon} size={20} pop={data.transfers.length} /> Move
        money between wallets
      </button>
      {data.transfers.length > 0 && (
        <ul className="mt-2">
          {data.transfers.slice(0, 3).map((t) => (
            <li
              key={t.id}
              className="flex min-h-12 items-center gap-2 border-line text-sm not-first:border-t"
            >
              <span className="min-w-0 flex-1">
                {t.from} to {t.to}{" "}
                <span className="text-soft">{formatDay(t.date, "short")}</span>
              </span>
              <span className="font-display font-bold">
                {formatMoney(t.amount)}
              </span>
              <button
                type="button"
                aria-label={`Undo ${t.from} to ${t.to}, ${formatMoney(t.amount)}`}
                onClick={() =>
                  void once(() => deleteTransfer(t.id), "Move undone")
                }
                className="grid size-11 place-items-center rounded-full text-bad"
              >
                <DeleteIcon size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function UntilEditor({
  until,
  today,
}: {
  until: string | null;
  today: string;
}) {
  const [draft, setDraft] = useState(until ?? "");
  const [error, setError] = useState<string>();
  const once = useOnce();
  useEffect(() => {
    setDraft(until ?? "");
    setError(undefined);
  }, [until]);

  const change = (value: string) => {
    setDraft(value);
    const result = validateUntil(value, today);
    setError(result.ok ? undefined : result.errors.until);
    if (result.ok && value !== until)
      void once(
        () => setPlan({ until: value }),
        `Set to last until ${formatDay(value, "short")}`,
      );
  };
  return (
    <UntilPicker value={draft} today={today} onChange={change} error={error} />
  );
}

interface ReservesProps {
  list: ReserveList;
  items: Reserve[];
  icon: Icon;
  title: string;
  placeholder: string;
  action: string;
  onAction: (item: Reserve) => void;
  today?: string;
  /** Only bills have due days. */
  onDue?: (item: Reserve) => void;
  children: ReactNode;
}

function Reserves({
  list,
  items,
  icon,
  title,
  placeholder,
  action,
  onAction,
  today = "",
  onDue,
  children,
}: ReservesProps) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const once = useOnce();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateReserve({ name, amount, due });
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    void once(async () => {
      await addReserve(list, result.value);
      setName("");
      setAmount("");
      setDue("");
    }, `${result.value.name} added`);
  };

  return (
    <Section id={onDue && "bills"} icon={icon} title={title}>
      <p className="text-sm text-soft">{items.length === 0 && children}</p>
      <ul className="mt-1">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex min-h-14 items-center gap-1 border-line py-1.5 not-first:border-t"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{item.name}</span>
              <span className="block font-display font-semibold text-soft">
                {formatMoney(item.amount)}
              </span>
              {onDue && <DueButton bill={item} today={today} onDue={onDue} />}
            </span>
            <button
              type="button"
              aria-label={`${action}: ${item.name}`}
              onClick={() => onAction(item)}
              className="flex h-11 items-center gap-1.5 rounded-full bg-tint px-4 font-bold text-accent"
            >
              <PopIcon icon={CheckIcon} size={18} /> {action}
            </button>
            <button
              type="button"
              aria-label={`Remove ${item.name}`}
              onClick={() =>
                void once(
                  () => removeReserve(list, item.id),
                  `${item.name} removed`,
                )
              }
              className="grid size-11 place-items-center rounded-full text-bad"
            >
              <DeleteIcon size={18} />
            </button>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <p className="mt-1 text-sm font-semibold text-soft">
          Total {formatMoney(sum(items))}
        </p>
      )}
      {items.length < MAX_RESERVES && (
        <form onSubmit={submit} noValidate className="mt-2">
          <div className="grid grid-cols-[1fr_6.5rem_auto] gap-2">
            <input
              aria-label={`${title}: name`}
              placeholder={placeholder}
              maxLength={MAX_NAME}
              value={name}
              aria-invalid={Boolean(errors.name)}
              onChange={(e) => {
                setName(e.target.value);
                setErrors({});
              }}
              className="field min-w-0"
            />
            <input
              aria-label={`${title}: amount in pesos`}
              placeholder="₱0"
              inputMode="decimal"
              autoComplete="off"
              maxLength={16}
              value={amount}
              aria-invalid={Boolean(errors.amount)}
              onChange={(e) => {
                setAmount(e.target.value);
                setErrors({});
              }}
              className="field min-w-0"
            />
            <button
              type="submit"
              aria-label={`Add to ${title.toLowerCase()}`}
              className="grid size-12 place-items-center rounded-2xl bg-collar text-collar-ink"
            >
              <PopIcon icon={AddIcon} size={22} pop={items.length} />
            </button>
          </div>
          {onDue && (
            <label className="mt-2 grid grid-cols-[auto_1fr] items-center gap-3 text-sm font-medium text-soft">
              Due (optional)
              <input
                type="date"
                value={due}
                min="2000-01-01"
                max="2100-12-31"
                aria-invalid={Boolean(errors.due)}
                onChange={(e) => {
                  setDue(e.target.value);
                  setErrors({});
                }}
                className="field min-w-0"
              />
            </label>
          )}
          {Object.values(errors).map((e) => (
            <p key={e} className="mt-1 text-sm font-semibold text-bad">
              {e}
            </p>
          ))}
        </form>
      )}
    </Section>
  );
}

function DueButton({
  bill,
  today,
  onDue,
}: {
  bill: Reserve;
  today: string;
  onDue: (bill: Reserve) => void;
}) {
  const says = bill.due ? dueSays(bill.due, today) : null;
  return (
    <button
      type="button"
      onClick={() => onDue(bill)}
      className={`flex min-h-11 items-center text-left text-sm font-semibold ${says?.when === "late" ? "text-bad" : "text-accent"}`}
    >
      {bill.due && says
        ? `${formatDay(bill.due, "short").replace(/, \d+$/, "")}, ${says.text.replace(/^Due /, "")}`
        : "Add due date"}
      <span className="sr-only">
        {bill.due ? `. Change when ${bill.name} is due` : ` to ${bill.name}`}
      </span>
    </button>
  );
}

function Savings({ saved }: { saved: number }) {
  const [text, setText] = useState(saved ? centavosToInput(saved) : "");
  const [error, setError] = useState<string>();
  const once = useOnce();
  useEffect(() => setText(saved ? centavosToInput(saved) : ""), [saved]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateSavings(text);
    setError(result.ok ? undefined : result.errors.savings);
    if (result.ok)
      void once(() => setPlan({ savings: result.value }), "Savings updated");
  };
  return (
    <Section icon={SavingsIcon} title="Other savings">
      <p className="text-sm text-soft">
        Savings without a goal, also kept out of your daily amount. Set it to 0
        if you need it back.
      </p>
      <form
        onSubmit={submit}
        noValidate
        className="mt-3 grid grid-cols-[1fr_auto] gap-2"
      >
        <input
          aria-label="Savings in pesos"
          placeholder="₱0"
          inputMode="decimal"
          autoComplete="off"
          maxLength={16}
          value={text}
          aria-invalid={Boolean(error)}
          onChange={(e) => {
            setText(e.target.value);
            setError(undefined);
          }}
          className="field min-w-0"
        />
        <button
          type="submit"
          className="h-12 rounded-2xl bg-collar px-6 font-bold text-collar-ink"
        >
          Save
        </button>
      </form>
      {error && <p className="mt-1 text-sm font-semibold text-bad">{error}</p>}
    </Section>
  );
}
