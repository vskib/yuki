import { useMemo, useState } from "react";
import { firstDay, isCounted, sum } from "../core/budget";
import { addDays, formatDay } from "../core/dates";
import { historySays } from "../core/guide";
import { centavosToInput, formatMoney } from "../core/money";
import { CATEGORIES, WALLETS, type AppData, type Expense } from "../core/types";
import { ExpenseList } from "./ExpenseList";
import { Guide } from "./Guide";
import { SearchIcon } from "./icons";
import { Mascot } from "./Mascot";
import { useKeyboard } from "./useKeyboard";

const PAGE = 30;
/** With less than this above the keyboard, the results need the room more than the tip does. */
const ROOM = 420;

const PERIODS: { label: string; from: (today: string) => string }[] = [
  { label: "Any time", from: () => "" },
  { label: "7 days", from: (today) => addDays(today, -6) },
  { label: "30 days", from: (today) => addDays(today, -29) },
  { label: "This month", from: (today) => `${today.slice(0, 7)}-01` },
];

function groupByDate(expenses: Expense[]): [string, Expense[]][] {
  const groups = new Map<string, Expense[]>();
  for (const e of expenses) {
    const group = groups.get(e.date);
    if (group) group.push(e);
    else groups.set(e.date, [e]);
  }
  return [...groups];
}

export function History({
  data,
  today,
  onEdit,
}: {
  data: AppData;
  today: string;
  onEdit: (e: Expense) => void;
}) {
  const { expenses } = data;
  const [shown, setShown] = useState(PAGE);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [wallet, setWallet] = useState("");
  const [period, setPeriod] = useState(0);
  const filtering =
    search.trim() !== "" || category !== "" || wallet !== "" || period !== 0;
  const matches = useMemo(() => {
    const words = search.trim().toLowerCase();
    const from = PERIODS[period]!.from(today);
    return expenses.filter(
      (e) =>
        (!category || e.category === category) &&
        (!wallet || e.wallet === wallet) &&
        (period === 0 || (e.date >= from && e.date <= today)) &&
        `${e.note} ${e.category} ${e.wallet} ${centavosToInput(e.amount)}`
          .toLowerCase()
          .includes(words),
    );
  }, [expenses, search, category, wallet, period, today]);
  const reset = () => {
    setSearch("");
    setCategory("");
    setWallet("");
    setPeriod(0);
  };
  const keyboard = useKeyboard();
  const groups = useMemo(() => groupByDate(matches), [matches]);

  return (
    <div className="px-4">
      <h1 className="px-1 text-[28px] font-bold">History</h1>
      {expenses.length > 0 && (!keyboard || keyboard.height >= ROOM) && (
        <Guide tip={historySays(expenses, today, filtering, matches.length)} />
      )}
      {expenses.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <label className="relative col-span-3">
            <span className="sr-only">Search expenses</span>
            <SearchIcon
              size={18}
              className="absolute top-[15px] left-3.5 text-soft"
            />
            <input
              type="search"
              placeholder="Search a note or amount"
              value={search}
              maxLength={60}
              onChange={(e) => setSearch(e.target.value)}
              className="field !bg-card !pl-10"
            />
          </label>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="field min-w-0 !bg-card !px-2"
          >
            <option value="">Type</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Wallet"
            value={wallet}
            onChange={(e) => setWallet(e.target.value)}
            className="field min-w-0 !bg-card !px-2"
          >
            <option value="">Wallet</option>
            {WALLETS.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
          <select
            aria-label="Period"
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
            className="field min-w-0 !bg-card !px-2"
          >
            {PERIODS.map(({ label }, i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}
      {filtering && (
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <p role="status" className="text-soft">
            {matches.length === 0
              ? "No expenses match."
              : `${matches.length} found, ${formatMoney(sum(matches))} in total`}
          </p>
          <button
            type="button"
            onClick={reset}
            className="h-11 shrink-0 px-2 font-bold text-accent"
          >
            Clear
          </button>
        </div>
      )}
      {expenses.length === 0 && (
        <div className="mt-10 text-center">
          <Mascot mood="asleep" className="mx-auto w-40" />
          <p className="mt-4 text-lg font-semibold">No expenses yet</p>
          <p className="text-soft">
            Tap the plus button to log your first one.
          </p>
        </div>
      )}
      <div className="mt-5 space-y-6">
        {groups.slice(0, shown).map(([date, items]) => (
          <section key={date}>
            <div className="flex items-baseline justify-between gap-3 px-2 pb-2">
              <h2 className="font-bold">
                {date === today ? "Today" : formatDay(date)}
              </h2>
              <p className="font-semibold text-soft">
                <span className="sr-only">Total </span>
                {formatMoney(sum(items))}
              </p>
            </div>
            {firstDay(data) !== null && !isCounted(date, data) && (
              <p className="px-2 pb-2 text-sm text-soft">
                Not counted. This is before the first money you added.
              </p>
            )}
            <div className="rounded-[20px] bg-card shadow-card px-3 py-1">
              <ExpenseList expenses={items} onEdit={onEdit} />
            </div>
          </section>
        ))}
      </div>
      {groups.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE)}
          className="mt-4 h-12 w-full rounded-full bg-tint font-bold text-accent"
        >
          Show earlier days
        </button>
      )}
    </div>
  );
}
