import { sum } from "./budget";
import { daysBetween } from "./dates";
import type { Reserve } from "./types";

export type DatedBill = Reserve & { due: string };

/** The bills with a due day, earliest first. */
export function comingUp(bills: readonly Reserve[]): {
  bills: DatedBill[];
  total: number;
} {
  const dated = bills
    .filter((b): b is DatedBill => b.due !== undefined)
    .sort((a, b) => a.due.localeCompare(b.due));
  return { bills: dated, total: sum(dated) };
}

export function dueSays(
  due: string,
  today: string,
): { text: string; when: "late" | "soon" | "later" } {
  const days = daysBetween(today, due);
  const count = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
  if (days < 0) return { text: `${count(-days)} overdue`, when: "late" };
  if (days === 0) return { text: "Due today", when: "soon" };
  if (days === 1) return { text: "Due tomorrow", when: "soon" };
  return { text: `${count(days)} left`, when: "later" };
}
