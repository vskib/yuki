import type { Budget } from "./budget";

export type Verdict =
  | { kind: "yes"; leftToday: number }
  /** Over today's limit but still within the money left. */
  | { kind: "stretch"; perDay: number; before: number; days: number }
  | { kind: "no"; short: number };

/** What buying something today would do to the budget. */
export function canAfford(
  budget: Extract<Budget, { status: "active" }>,
  price: number,
): Verdict {
  const { moneyLeft, safeToday, dailyLimit, daysLeft } = budget;
  if (price > moneyLeft)
    return { kind: "no", short: price - Math.max(0, moneyLeft) };
  if (price <= safeToday) return { kind: "yes", leftToday: safeToday - price };
  const days = Math.max(1, daysLeft - 1);
  return {
    kind: "stretch",
    perDay: Math.floor((moneyLeft - price) / days),
    before: dailyLimit,
    days,
  };
}
