import { motion } from "motion/react";
import { useMemo } from "react";
import {
  computeBudget,
  isCounted,
  overspend,
  type Budget,
} from "../core/budget";
import { formatDay } from "../core/dates";
import { quickPicks, weeklyRecap } from "../core/insights";
import { catSays, greeting, recapSays } from "../core/message";
import { formatMoney } from "../core/money";
import type { Badge } from "../core/badges";
import type { AppData, Expense, Reserve } from "../core/types";
import { utangTotals } from "../core/utang";
import { addExpense } from "../db";
import { BackupReminder } from "./BackupReminder";
import { CATEGORY_STYLE } from "./categories";
import { CAT_NAME } from "./catArt";
import { ComingUp } from "./ComingUp";
import { ExpenseList } from "./ExpenseList";
import { FitText } from "./FitText";
import { AddIcon, CalendarIcon, CashIcon, InfoIcon, UtangIcon } from "./icons";
import { Mascot } from "./Mascot";
import { UntilEditor } from "./MoneyScreen";
import { PopIcon } from "./PopIcon";
import { QuickActions, type MoneySection } from "./QuickActions";
import { Section } from "./Section";
import { SpendingCards } from "./SpendingCards";
import { NewBadge } from "./StreakBadges";
import { useOnce } from "./useOnce";
import { useClock } from "./useToday";

interface Props {
  data: AppData;
  today: string;
  onEdit: (e: Expense) => void;
  onAddMoney: () => void;
  onPay: (bill: Reserve) => void;
  onMove: () => void;
  /** Goes to a part of the Money tab. */
  onSection: (section: MoneySection) => void;
  onBreakdown: () => void;
  badges: Badge[];
  onBadges: () => void;
}

export function Today({
  data,
  today,
  onEdit,
  onAddMoney,
  onPay,
  onMove,
  onSection,
  onBreakdown,
  badges,
  onBadges,
}: Props) {
  const { expenses, incomes, plan } = data;
  const budget = useMemo(() => computeBudget(data, today), [data, today]);
  const picks = useMemo(() => quickPicks(expenses, today), [expenses, today]);
  const recap = useMemo(() => weeklyRecap(expenses, today), [expenses, today]);
  const newBadge = badges.find((b) => b.earnedOn === today);
  const once = useOnce();
  const hello = useClock(greeting);
  const todays = expenses.filter((e) => e.date === today);
  const message = catSays(budget);
  const worried = message.mood === "worried";
  const noMoney = budget.status === "no-money";
  return (
    <>
      {/* Below the buttons that stay at the top. */}
      <header className="px-5 pt-[58px]">
        <h1 className="font-sans text-xs font-semibold tracking-[0.08em] text-soft uppercase">
          {formatDay(today)}
        </h1>
        <FitText
          text={`${hello}, ${data.nickname}!`}
          max={26}
          min={19}
          className="mt-0.5 font-display leading-tight break-words"
        >
          {hello}, <b>{data.nickname}</b>!
        </FitText>
      </header>

      <section
        aria-label="Budget status"
        className="relative mt-1 flex min-h-40 items-end"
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
          className="relative mr-4 mb-4 ml-3 min-w-0 flex-1 rounded-[22px] bg-card px-4 py-3"
        >
          <span
            aria-hidden
            className="absolute bottom-7 -left-1.5 size-4 rotate-45 rounded-[3px] bg-card"
          />
          <p className="relative font-display font-bold text-accent">
            {CAT_NAME}
          </p>
          <p
            role="status"
            className={`relative text-[15px] leading-snug font-semibold ${worried ? "text-bad" : ""}`}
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
        {budget.status === "no-date" && (
          <Section icon={CalendarIcon} title="Make it last until">
            <UntilEditor until={plan?.until ?? null} today={today} />
          </Section>
        )}
        {noMoney ? (
          <button
            type="button"
            onClick={onAddMoney}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
          >
            <PopIcon icon={CashIcon} pop={incomes.length} /> Add money
          </button>
        ) : (
          <>
            <QuickActions
              onAddMoney={onAddMoney}
              onMove={onMove}
              onSection={onSection}
            />
            <SpendingCards
              data={data}
              today={today}
              onBreakdown={onBreakdown}
            />
          </>
        )}

        <ComingUp
          bills={plan?.setAside ?? []}
          today={today}
          onPay={onPay}
          onAll={() => onSection("bills")}
        />

        <section className="rounded-[20px] bg-card shadow-card px-3 pt-4 pb-2">
          <div className="flex items-baseline justify-between px-2">
            <h2 className="text-lg font-bold">Today's expenses</h2>
            {todays.length > 1 && (
              <span className="font-semibold text-soft">
                {todays.length} logged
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
                  className="flex h-11 max-w-full items-center gap-2 rounded-full bg-card pr-4 pl-1.5 font-semibold"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tile text-white">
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

        <UtangNote data={data} />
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
  const size =
    text.length <= 10
      ? "text-[clamp(2.25rem,13vw,3.25rem)]"
      : "text-[clamp(1.75rem,9vw,2.25rem)]";
  const used = active
    ? active.dailyLimit > 0
      ? Math.min(1, active.spentToday / active.dailyLimit)
      : 1
    : 0;

  return (
    <section className="rounded-[20px] bg-card shadow-card p-5">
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
        <>
          <div aria-hidden className="mt-2 h-2.5 rounded-full bg-well">
            <motion.div
              className={`h-full rounded-full ${over ? "bg-bad" : "bg-collar"}`}
              initial={{ width: 0 }}
              animate={{ width: `${used * 100}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
          <p className="mt-2 text-soft">
            {formatMoney(active.spentToday)} spent of{" "}
            {formatMoney(Math.max(0, active.dailyLimit))}
          </p>
          <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-line pt-4">
            <span className="text-soft">
              {active.daysLeft === 1
                ? "Left for today, the last day"
                : `Left for ${active.daysLeft} days, until ${formatDay(active.until, "short").replace(/, \d+$/, "")}`}
            </span>
            <span
              className={`font-display text-xl font-bold ${active.moneyLeft < 0 ? "text-bad" : ""}`}
            >
              {formatMoney(active.moneyLeft)}
            </span>
          </p>
        </>
      )}
      {budget.waiting > 0 && (
        <p className="mt-1 text-sm text-soft">
          Still waiting for {formatMoney(budget.waiting)}. Not counted yet.
        </p>
      )}
    </section>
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
