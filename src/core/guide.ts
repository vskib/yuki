import { computeBudget, overspend, type Budget } from "./budget";
import { formatDay } from "./dates";
import { comingUp, dueSays } from "./due";
import { daysShort, spendingReport } from "./insights";
import { formatMoney } from "./money";
import { WALLETS, type AppData } from "./types";
import { walletBalances } from "./wallets";

/** Yuki's tip on a page: the one thing that matters most there. Without one, Yuki stays away, so that a tip is worth reading. */
export interface Tip {
  mood: "alert" | "worried" | "wave" | "think" | "cool";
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

export function dashboardSays(data: AppData, today: string): Tip | null {
  const { expenses, incomes } = data;
  const budget = computeBudget(data, today);
  const problem =
    shortOfMoney(budget) ??
    tooFast(budget, spendingReport(expenses, today, 7).average);
  if (problem) return problem;
  if (expenses.length === 0 && incomes.length > 0)
    return {
      mood: "wave",
      text: "Log what you buy, and I'll show where your money goes.",
    };
  return null;
}

export function moneySays(data: AppData, today: string): Tip | null {
  const { setAside = [], waiting = [] } = data.plan ?? {};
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
  return null;
}
