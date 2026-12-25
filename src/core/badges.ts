import { addDays } from "./dates";
import type { Expense } from "./types";

/** What Yuki can wear. The cap is there from the start; every other one comes with a badge. */
export type Outfit =
  "cap" | "cozy" | "street" | "dj" | "graduate" | "astronaut" | "royal";

export const BADGES = [
  { days: 3, outfit: "cozy", name: "Cozy" },
  { days: 7, outfit: "street", name: "Street" },
  { days: 14, outfit: "dj", name: "DJ" },
  { days: 30, outfit: "graduate", name: "Graduate" },
  { days: 60, outfit: "astronaut", name: "Astronaut" },
  { days: 100, outfit: "royal", name: "Royal" },
] as const satisfies readonly { days: number; outfit: Outfit; name: string }[];

export type Badge = (typeof BADGES)[number] & {
  /** The day a streak first got this long. Null until then. */
  earnedOn: string | null;
};

export const isOutfit = (v: unknown): v is Outfit =>
  v === "cap" || BADGES.some((b) => b.outfit === v);

/** Badges for the longest streaks so far. Worked out from the expenses, so nothing extra is stored or backed up. */
export function streakBadges(
  expenses: readonly Expense[],
  today: string,
): { best: number; badges: Badge[] } {
  const days = [...new Set(expenses.map((e) => e.date))]
    .filter((date) => date <= today)
    .sort();
  /** The day the best streak first reached each length, from 1 up. */
  const reached: string[] = [];
  let length = 0;
  days.forEach((date, i) => {
    length = i > 0 && addDays(days[i - 1]!, 1) === date ? length + 1 : 1;
    if (length > reached.length) reached.push(date);
  });
  return {
    best: reached.length,
    badges: BADGES.map((b) => ({
      ...b,
      earnedOn: reached[b.days - 1] ?? null,
    })),
  };
}

export interface OutfitChoice {
  outfit: Outfit;
  /** Days of the highest badge there was when choosing. */
  highest: number;
}

export const highestBadge = (badges: readonly Badge[]): Badge | undefined =>
  badges.findLast((b) => b.earnedOn);

/** A choice lasts until a higher badge is earned, or its own badge is gone. */
export function outfitToWear(
  badges: readonly Badge[],
  choice: OutfitChoice | null,
): Outfit {
  const top = highestBadge(badges);
  if (!top) return "cap";
  const has =
    choice &&
    (choice.outfit === "cap" ||
      badges.some((b) => b.earnedOn && b.outfit === choice.outfit));
  return has && choice.highest >= top.days ? choice.outfit : top.outfit;
}
