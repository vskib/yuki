import { computeBudget, overspend, sum, type Budget } from "./budget";
import { addDays, formatDay } from "./dates";
import { comingUp, dueSays } from "./due";
import { daysShort, spendingReport } from "./insights";
import { formatMoney } from "./money";
import { WALLETS, type AppData, type Expense } from "./types";
import { walletBalances } from "./wallets";

/** Yuki's tip at the top of a page: the one thing that matters most there. */
export interface Tip {
  mood: "happy" | "alert" | "worried" | "wave" | "love" | "think" | "cool";
  text: string;
}

/** More than today's limit is a matter for the Today page. */
function shortOfMoney(budget: Budget): Tip | null {
  const over = overspend(budget);
  if (!over || over.kind === "today") return null;
  return {
    mood: "worried",
    text: `You're ${formatMoney(over.amount)} short. Add money you got, or skip what can wait.`,
  };
}

/** The daily amount that still reaches the day, when the pace of the past week does not. */
function tooFast(budget: Budget, average: number): Tip | null {
  if (budget.status !== "active") return null;
  const short = daysShort(budget, average);
  if (short === null || short <= 0) return null;
  const { safeToday, dailyLimit, moneyLeft, daysLeft, until } = budget;
  const keep =
    safeToday >= 0
      ? `Keep to about ${formatMoney(dailyLimit)}`
      : `From tomorrow, keep to about ${formatMoney(Math.floor(moneyLeft / (daysLeft - 1)))}`;
  const day = formatDay(until, "short").replace(/, \d+$/, "");
  return {
    mood: "worried",
    text: `Let's slow down. ${keep} a day and you'll reach ${day}.`,
  };
}

/** `length` is how many days the page is showing. */
export function dashboardSays(
  data: AppData,
  today: string,
  length: number,
): Tip {
  const { expenses } = data;
  const budget = computeBudget(data, today);
  const problem =
    shortOfMoney(budget) ??
    tooFast(budget, spendingReport(expenses, today, 7).average);
  if (problem) return problem;
  if (expenses.length === 0)
    return {
      mood: "wave",
      text: "Log what you buy, and I'll show where your money goes.",
    };
  const { total, categories, hasPrevious, previousTotal } = spendingReport(
    expenses,
    today,
    length,
  );
  const top = categories[0];
  if (!top)
    return {
      mood: "cool",
      text: `Nothing spent in ${length} days. Did you forget to log something?`,
    };
  if (hasPrevious && total < previousTotal)
    return {
      mood: "love",
      text: `Less than the ${length} days before. Nice work! ${top.category} is still your biggest.`,
    };
  return {
    mood: "cool",
    text: `${top.category} takes the most. Slide across the bars to see each day.`,
  };
}

/** `found` is how many expenses match, while something is being looked for. */
export function historySays(
  expenses: readonly Expense[],
  today: string,
  filtering: boolean,
  found: number,
): Tip {
  if (filtering)
    return found === 0
      ? {
          mood: "think",
          text: "I can't find that. Try fewer words, or tap Clear.",
        }
      : { mood: "happy", text: "Found it! Tap one to change or delete it." };
  if (!expenses.some((e) => e.date === today))
    return {
      mood: "wave",
      text: "Nothing logged today yet. Did you buy anything?",
    };
  const biggest = expenses
    .filter((e) => e.date > addDays(today, -7) && e.date <= today)
    .reduce((a, b) => (b.amount > a.amount ? b : a));
  return {
    mood: "cool",
    text: `Biggest in 7 days: ${biggest.note || biggest.category}, ${formatMoney(biggest.amount)}. Tap any to fix it.`,
  };
}

export function moneySays(data: AppData, today: string): Tip {
  const { setAside = [], waiting = [], goals = [] } = data.plan ?? {};
  const balances = walletBalances(data, today);
  const below = WALLETS.find((w) => balances[w] < 0);
  if (below)
    return {
      mood: "worried",
      text: `Your ${below} is below zero. Tap it and enter what it really has.`,
    };
  const bill = comingUp(setAside).bills[0];
  const due = bill && dueSays(bill.due, today);
  if (due && due.when !== "later")
    return {
      mood: due.when === "late" ? "worried" : "alert",
      text: `${bill.name}: ${due.text.toLowerCase()}. Tap Paid once you've paid it.`,
    };
  const budget = computeBudget(data, today);
  if (budget.status === "no-money")
    return {
      mood: "wave",
      text: "Add the money you have, and I'll plan your days.",
    };
  const problem = shortOfMoney(budget);
  if (problem) return problem;
  if (budget.status === "no-date")
    return {
      mood: "alert",
      text: "Choose how long your money should last, below.",
    };
  if (waiting[0])
    return {
      mood: "cool",
      text: `Did ${waiting[0].name} come? Tap Arrived and I'll count it.`,
    };
  const goal = goals.find((g) => g.saved < g.target);
  if (goal)
    return {
      mood: "love",
      text: `${goal.name} is ${Math.floor((goal.saved * 100) / goal.target)}% there. Keep going!`,
    };
  return {
    mood: "happy",
    text: `All in order. ${setAside.length > 0 ? `${formatMoney(sum(setAside))} is safe for your bills.` : "Tap a wallet if it has a different amount."}`,
  };
}
