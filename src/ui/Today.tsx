import { motion } from "motion/react";
import { useContext, useMemo } from "react";
import {
  computeBudget,
  isCounted,
  overspend,
  sum,
  type Budget,
} from "../core/budget";
import { formatDay } from "../core/dates";
import { quickPicks, streak, weeklyRecap } from "../core/insights";
import { catSays, greeting, recapSays } from "../core/message";
import { formatMoney } from "../core/money";
import type { Badge } from "../core/badges";
import type { AppData, Expense } from "../core/types";
import { utangTotals } from "../core/utang";
import { addExpense } from "../db";
import { BackupReminder } from "./BackupReminder";
import { CATEGORY_STYLE } from "./categories";
import { CAT_NAME } from "./catArt";
import { ExpenseList } from "./ExpenseList";
import {
  AddIcon,
  CalendarIcon,
  CashIcon,
  InfoIcon,
  LimitIcon,
  StreakIcon,
  UtangIcon,
  WaitingIcon,
  WalletIcon,
  type Icon,
} from "./icons";
import { Mascot } from "./Mascot";
import { UntilEditor } from "./MoneyScreen";
import { PopIcon } from "./PopIcon";
import { Section } from "./Section";
import { NewBadge } from "./StreakBadges";
import { UpdateContext } from "./update";
import { useOnce } from "./useOnce";
import { useClock } from "./useToday";

interface Props {
  data: AppData;
  today: string;
  onEdit: (e: Expense) => void;
  onAddMoney: () => void;
  badges: Badge[];
  onBadges: () => void;
}

export function Today({
  data,
  today,
  onEdit,
  onAddMoney,
  badges,
  onBadges,
}: Props) {
  const { expenses, incomes, plan } = data;
  const budget = useMemo(() => computeBudget(data, today), [data, today]);
  const picks = useMemo(() => quickPicks(expenses, today), [expenses, today]);
  const days = useMemo(() => streak(expenses, today), [expenses, today]);
  const recap = useMemo(() => weeklyRecap(expenses, today), [expenses, today]);
  const newBadge = badges.find((b) => b.earnedOn === today);
  const once = useOnce();
  const hello = useClock(greeting);
  const todays = expenses.filter((e) => e.date === today);
  const message = catSays(budget);
  const worried = message.mood === "worried";
  const { waiting } = useContext(UpdateContext);

  return (
    <>
      {/* Room on the right for the settings button, and the update button while there is one. */}
      <header
        className={`flex items-start justify-between gap-2 pl-5 ${waiting ? "flex-wrap pr-[120px]" : "pr-[68px]"}`}
      >
        <div>
          <h1 className="text-[28px] leading-tight font-bold">
            {formatDay(today)}
          </h1>
          {budget.status === "active" && (
            <p className="text-soft">
              {budget.daysLeft === 1
                ? "Last day for this money"
                : `${budget.daysLeft} days to make it last`}
            </p>
          )}
        </div>
        {days > 1 && (
          <button
            type="button"
            onClick={onBadges}
            className="flex h-11 shrink-0 items-center gap-1 rounded-full bg-tint px-3 font-display font-bold text-accent"
          >
            <PopIcon icon={StreakIcon} size={20} pop={days} /> {days}
            <span className="sr-only">days in a row logged. See badges</span>
          </button>
        )}
      </header>

      <section
        aria-label="Budget status"
        className="relative mt-5 flex min-h-40 items-end"
      >
        <div
          className={`absolute inset-x-0 bottom-0 h-28 transition-colors duration-500 ${worried ? "bg-[#bf2237]" : "bg-collar"}`}
        />
        <Mascot
          mood={message.mood}
          className={`relative shrink-0 [&_svg]:block [&_svg]:overflow-visible ml-1.5 mb-1 w-36`}
        />
        <motion.div
          key={message.text}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 420,
            damping: 20,
            delay: 0.08,
          }}
          style={{ originX: 0 }}
          className="relative mr-4 mb-4 ml-3 min-w-0 flex-1 rounded-[22px] bg-card px-4 py-3 shadow-soft"
        >
          <span
            aria-hidden
            className="absolute bottom-7 -left-1.5 size-4 rotate-45 rounded-[3px] bg-card"
          />
          <p className="relative font-display font-bold text-accent">
            {CAT_NAME}
          </p>
          {data.nickname && (
            <p className="relative leading-snug font-semibold break-words">
              {hello}, {data.nickname}!
            </p>
          )}
          <p
            role="status"
            className={`relative leading-snug font-semibold ${worried ? "text-bad" : ""}`}
          >
            {message.text}
          </p>
        </motion.div>
      </section>

      <div className="space-y-4 px-4 pt-4">
        {newBadge && (
          <NewBadge key={newBadge.days} badge={newBadge} onSee={onBadges} />
        )}
        {budget.status !== "no-money" && <Numbers budget={budget} />}
        <UtangNote data={data} />
        {budget.status === "no-date" && (
          <Section icon={CalendarIcon} title="Make it last until">
            <UntilEditor until={plan?.until ?? null} today={today} />
          </Section>
        )}
        <button
          type="button"
          onClick={onAddMoney}
          className={`flex w-full items-center justify-center gap-2 rounded-full font-display text-lg font-bold ${budget.status === "no-money" ? "h-14 bg-collar text-collar-ink" : "h-12 bg-tint text-accent"}`}
        >
          <PopIcon icon={CashIcon} pop={incomes.length} /> Add money
        </button>

        {recap && (
          <Section icon={CalendarIcon} title="Your week so far">
            <p className="font-display text-3xl font-bold break-words">
              {formatMoney(recap.total)}
            </p>
            <p className="text-sm text-soft">spent since Monday</p>
            <p className="mt-2 font-semibold break-words">{recapSays(recap)}</p>
          </Section>
        )}

        <BackupReminder data={data} today={today} />

        {picks.length > 0 && (
          <section aria-label="Add again">
            <h2 className="px-2 text-lg font-bold">Add again</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {picks.map((pick) => (
                <motion.button
                  key={`${pick.category}${pick.amount}${pick.note}`}
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() =>
                    void once(
                      () => addExpense({ ...pick, date: today }),
                      `${pick.note || pick.category} added`,
                    )
                  }
                  className="flex h-11 max-w-full items-center gap-2 rounded-full bg-card pr-4 pl-1.5 font-semibold shadow-soft"
                >
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full text-white"
                    style={{ background: CATEGORY_STYLE[pick.category].color }}
                  >
                    <PopIcon
                      icon={CATEGORY_STYLE[pick.category].icon}
                      size={16}
                    />
                  </span>
                  <span className="truncate">{pick.note || pick.category}</span>
                  <span className="font-display text-soft">
                    {formatMoney(pick.amount)}
                  </span>
                  <AddIcon size={16} className="shrink-0 text-accent" />
                </motion.button>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-[26px] bg-card p-3 shadow-soft">
          <div className="flex items-baseline justify-between px-2 pt-1">
            <h2 className="text-lg font-bold">Today's expenses</h2>
            {todays.length > 0 && (
              <span className="font-semibold text-soft">
                {formatMoney(sum(todays))}
              </span>
            )}
          </div>
          {todays.length ? (
            <ExpenseList expenses={todays} onEdit={onEdit} />
          ) : (
            <p className="px-2 pt-1 pb-3 text-soft">
              Nothing logged yet. Tap the plus button to add one.
            </p>
          )}
          {todays.length > 0 && !isCounted(today, data) && (
            <p className="flex gap-2 px-2 pb-2 text-sm text-soft">
              <InfoIcon size={18} className="mt-0.5 shrink-0" /> You haven't
              added any money yet, so these are kept but not counted.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function Numbers({
  budget,
}: {
  budget: Exclude<Budget, { status: "no-money" }>;
}) {
  const over = overspend(budget);
  const active = budget.status === "active" ? budget : null;
  const main = over
    ? {
        label: {
          money: "Over the money you got by",
          held: "Into money you set aside by",
          today: "Over today's limit by",
        }[over.kind],
        value: over.amount,
      }
    : active
      ? { label: "Safe to spend today", value: active.safeToday }
      : { label: "Money you have", value: budget.moneyLeft };
  const text = formatMoney(main.value);
  // Long amounts get smaller type, then the full width of the card.
  const size =
    text.length <= 7
      ? "text-[clamp(2rem,11.8vw,3rem)]"
      : text.length <= 10
        ? "text-[clamp(1.5rem,8.4vw,2.25rem)]"
        : "text-3xl";

  return (
    <>
      <section className="flex items-center gap-3 rounded-[26px] bg-card p-5 shadow-soft">
        <div className="min-w-0 flex-1">
          <h2 className="font-sans font-semibold text-soft">{main.label}</h2>
          <motion.p
            key={main.value}
            data-testid="main-number"
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
            style={{ originX: 0 }}
            className={`font-display leading-tight font-bold tracking-tight ${size} ${over ? "text-bad" : ""}`}
          >
            {text}
          </motion.p>
          {active && (
            <p className="mt-1 text-sm text-soft">
              {formatMoney(active.spentToday)} spent today
            </p>
          )}
        </div>
        {active && text.length <= 10 && (
          <Ring
            used={
              active.dailyLimit > 0 ? active.spentToday / active.dailyLimit : 1
            }
            bad={Boolean(over)}
          />
        )}
      </section>

      {active && (
        <div className="grid grid-cols-2 gap-4">
          <Tile
            icon={WalletIcon}
            label="Money left"
            value={formatMoney(active.moneyLeft)}
            bad={active.moneyLeft < 0}
          />
          <Tile
            icon={LimitIcon}
            label="Today's limit"
            value={formatMoney(Math.max(0, active.dailyLimit))}
          />
        </div>
      )}
      {active && (
        <p className="flex gap-2 px-2 text-sm text-soft">
          <InfoIcon size={18} className="mt-0.5 shrink-0" />
          Counts only money that has arrived, spread until{" "}
          {formatDay(active.until)}.
        </p>
      )}
      {budget.waiting > 0 && (
        <p className="flex gap-2 px-2 text-sm text-soft">
          <WaitingIcon size={18} className="mt-0.5 shrink-0" />
          Still waiting for {formatMoney(budget.waiting)}. Not counted yet.
        </p>
      )}
    </>
  );
}

function UtangNote({ data }: { data: AppData }) {
  const { owe, owed } = utangTotals(data.plan);
  const notes = [
    owe > 0 && `You owe ${formatMoney(owe)}.`,
    owed > 0 &&
      `${formatMoney(owed)} is owed to you. Not counted until you get it back.`,
  ].filter(Boolean);
  if (notes.length === 0) return null;
  return (
    <p className="flex gap-2 px-2 text-sm text-soft">
      <UtangIcon size={18} className="mt-0.5 shrink-0" />
      {notes.join(" ")}
    </p>
  );
}

function Tile({
  icon,
  label,
  value,
  bad,
}: {
  icon: Icon;
  label: string;
  value: string;
  bad?: boolean;
}) {
  return (
    <section className="rounded-[26px] bg-card p-4 shadow-soft">
      <span className="grid size-10 place-items-center rounded-2xl bg-tint text-accent">
        <PopIcon icon={icon} size={20} delay={0.1} />
      </span>
      <h2 className="mt-2.5 font-sans text-sm font-medium text-soft">
        {label}
      </h2>
      <p
        className={`font-display text-xl font-bold break-words ${bad ? "text-bad" : ""}`}
      >
        {value}
      </p>
    </section>
  );
}

function Ring({ used, bad }: { used: number; bad: boolean }) {
  const share = Math.min(1, Math.max(0, used));
  return (
    <div className="relative size-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="-rotate-90" aria-hidden>
        <circle
          cx="42"
          cy="42"
          r="35"
          fill="none"
          strokeWidth="10"
          className="stroke-well"
        />
        {share > 0 && (
          <motion.circle
            cx="42"
            cy="42"
            r="35"
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            className={bad ? "stroke-bad" : "stroke-collar"}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: share }}
            transition={{ type: "spring", stiffness: 90, damping: 18 }}
          />
        )}
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center leading-none">
        <span className="font-display text-lg font-bold">
          {used > 9.99 ? "999+" : Math.floor(used * 100)}%
        </span>
        <span className="text-xs text-soft">used</span>
      </p>
    </div>
  );
}
