import { daysBetween } from "./dates";
import { EMPTY_PLAN, type AppData, type Income, type Plan } from "./types";

interface Totals {
  /** Money that has arrived, up to today. */
  received: number;
  /** Everything spent since the first money arrived, later days included. */
  spent: number;
  /** Bills set aside plus savings and goals. */
  held: number;
  /** Expected money that has not arrived. Shown, never counted. */
  waiting: number;
  moneyLeft: number;
}

export type Budget =
  | { status: "no-money" }
  | (Totals & { status: "no-date" })
  | (Totals & {
      status: "active";
      until: string;
      daysLeft: number;
      spentToday: number;
      dailyLimit: number;
      safeToday: number;
    });

export const sum = (items: readonly { amount: number }[]): number =>
  items.reduce((t, i) => t + i.amount, 0);

/** General savings plus what is in every goal. */
export const totalSaved = ({ savings, goals = [] }: Plan): number =>
  goals.reduce((t, g) => t + g.saved, savings);

export const firstDay = (incomes: readonly Income[]): string | null =>
  incomes.reduce<string | null>(
    (first, i) => (first === null || i.date < first ? i.date : first),
    null,
  );

/** Expenses from before the first money are kept but not counted. */
export function isCounted(date: string, incomes: readonly Income[]): boolean {
  const first = firstDay(incomes);
  return first !== null && date >= first;
}

export function computeBudget(
  { plan, incomes, expenses }: AppData,
  today: string,
): Budget {
  const arrived = incomes.filter((i) => i.date <= today);
  const first = firstDay(arrived);
  if (first === null) return { status: "no-money" };

  const { until, setAside, waiting } = plan ?? EMPTY_PLAN;
  const received = sum(arrived);
  const held = sum(setAside) + totalSaved(plan ?? EMPTY_PLAN);
  const counted = expenses.filter((e) => e.date >= first);
  const spent = sum(counted);
  const totals: Totals = {
    received,
    spent,
    held,
    waiting: sum(waiting),
    moneyLeft: received - held - spent,
  };
  if (until === null || until < today) return { status: "no-date", ...totals };

  const spentToday = sum(counted.filter((e) => e.date === today));
  const daysLeft = daysBetween(today, until) + 1;
  const dailyLimit = Math.floor((totals.moneyLeft + spentToday) / daysLeft);
  return {
    status: "active",
    ...totals,
    until,
    daysLeft,
    spentToday,
    dailyLimit,
    safeToday: dailyLimit - spentToday,
  };
}

export interface Overspend {
  kind: "money" | "held" | "today";
  amount: number;
}

/** The most serious overspending problem, or null when on track. */
export function overspend(budget: Budget): Overspend | null {
  if (budget.status === "no-money") return null;
  const cash = budget.received - budget.spent;
  if (cash < 0) return { kind: "money", amount: -cash };
  if (budget.moneyLeft < 0) return { kind: "held", amount: -budget.moneyLeft };
  if (budget.status === "active" && budget.safeToday < 0)
    return { kind: "today", amount: -budget.safeToday };
  return null;
}
