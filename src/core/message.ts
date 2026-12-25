import type { Verdict } from "./afford";
import { overspend, type Budget } from "./budget";
import type { WeeklyRecap } from "./insights";
import { formatMoney } from "./money";

export interface CatMessage {
  mood: "asleep" | "happy" | "alert" | "worried";
  text: string;
}

/** What the cat says about a price. */
export function affordSays(verdict: Verdict): { title: string; text: string } {
  switch (verdict.kind) {
    case "yes":
      return {
        title: "Yes, it fits today",
        text: `You'd still have ${formatMoney(verdict.leftToday)} for the rest of today.`,
      };
    case "no":
      return {
        title: "Not right now",
        text: `You're ${formatMoney(verdict.short)} short, without touching your bills and savings.`,
      };
    case "stretch":
      return {
        title: "You can, but it's over today's limit",
        text: `You'd have ${formatMoney(verdict.perDay)} a day for the next ${verdict.days} day${verdict.days === 1 ? "" : "s"}. Your limit today is ${formatMoney(verdict.before)}.`,
      };
  }
}

/** What the cat says about the week. Sunday is not over yet, so good news is only "so far". */
export function recapSays({ top, change }: WeeklyRecap): string {
  const most = `${top.category} took the most, at ${formatMoney(top.amount)}.`;
  if (change === null) return most;
  if (change === 0) return `${most} So far you spent the same as last week.`;
  if (change < 0)
    return `${most} So far you spent ${formatMoney(-change)} less than last week. Nice work!`;
  return `${most} You spent ${formatMoney(change)} more than last week. Let's go easier next week.`;
}

/** How the cat says hello. The small hours still count as the evening. */
export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return "Good morning";
  return hour >= 12 && hour < 18 ? "Good afternoon" : "Good evening";
}

/** What the cat says about the budget right now. */
export function catSays(budget: Budget): CatMessage {
  if (budget.status === "no-money") {
    return {
      mood: "happy",
      text: "Add the money you have and I'll work out what you can spend each day.",
    };
  }
  const over = overspend(budget);
  if (over) {
    const amount = formatMoney(over.amount);
    const text = {
      money: `You've logged ${amount} more than the money you got. Add any money I don't know about.`,
      held: `You're ${amount} into the money you set aside for bills and savings.`,
      today: `You're ${amount} over today's limit. The days ahead will have a little less.`,
    }[over.kind];
    return { mood: "worried", text };
  }
  if (budget.status === "no-date") {
    return {
      mood: "alert",
      text: `You have ${formatMoney(budget.moneyLeft)}. Tell me how long it should last.`,
    };
  }

  const { safeToday, dailyLimit, spentToday, waiting } = budget;
  if (dailyLimit === 0) {
    return {
      mood: "alert",
      text: `There is nothing left to spend.${waiting > 0 ? ` You're still waiting for ${formatMoney(waiting)}.` : ""}`,
    };
  }
  if (safeToday === 0)
    return {
      mood: "alert",
      text: "You've used exactly today's limit. Try to stop here.",
    };
  if (safeToday * 5 <= dailyLimit)
    return {
      mood: "alert",
      text: `Only ${formatMoney(safeToday)} left for today. Go easy.`,
    };
  if (spentToday === 0)
    return {
      mood: "happy",
      text: `Nothing spent yet today. You have ${formatMoney(safeToday)} to use.`,
    };
  return {
    mood: "happy",
    text: `You're on track, with ${formatMoney(safeToday)} left for today.`,
  };
}
