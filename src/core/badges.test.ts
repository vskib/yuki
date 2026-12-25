import { describe, expect, it } from "vitest";
import { BADGES, outfitToWear, streakBadges, type Outfit } from "./badges";
import { addDays } from "./dates";
import type { Expense } from "./types";

let n = 0;
const spend = (date: string): Expense => ({
  id: `e${n++}`,
  date,
  amount: 1,
  category: "Food",
  note: "",
  wallet: "Cash",
  createdAt: n,
});
/** One expense a day for `length` days, ending on `last`. */
const run = (last: string, length: number) =>
  Array.from({ length }, (_, i) => spend(addDays(last, -i)));
const earned = (expenses: Expense[], today: string) =>
  streakBadges(expenses, today)
    .badges.filter((b) => b.earnedOn)
    .map((b) => [b.days, b.earnedOn]);

describe("streakBadges", () => {
  const today = "2026-03-10";
  it("has nothing to show without expenses", () => {
    expect(streakBadges([], today).best).toBe(0);
    expect(earned([], today)).toEqual([]);
  });
  it("is earned on the day the streak reaches its length", () => {
    expect(earned(run(today, 2), today)).toEqual([]);
    expect(earned(run(today, 3), today)).toEqual([[3, today]]);
    expect(earned(run(today, 9), today)).toEqual([
      [3, "2026-03-04"],
      [7, "2026-03-08"],
    ]); // across the end of February
    expect(earned(run(today, 100), today).map(([days]) => days)).toEqual(
      BADGES.map((b) => b.days),
    );
  });
  it("stays after the streak breaks, and is not earned a second time", () => {
    const e = [...run("2026-01-10", 4), ...run(today, 3)];
    expect(earned(e, today)).toEqual([[3, "2026-01-09"]]);
    expect(streakBadges(e, today).best).toBe(4);
  });
  it("counts a day once and does not join runs across a gap", () => {
    expect(earned([...run(today, 2), ...run(today, 2)], today)).toEqual([]);
    expect(earned([...run(today, 2), ...run("2026-03-07", 2)], today)).toEqual(
      [],
    );
  });
  it("ignores days that have not come yet", () => {
    expect(streakBadges(run("2026-03-12", 4), today)).toMatchObject({
      best: 2,
    });
    expect(earned(run("2026-03-12", 4), today)).toEqual([]);
  });
});

describe("outfitToWear", () => {
  const having = (...days: number[]) =>
    BADGES.map((b) => ({
      ...b,
      earnedOn: days.includes(b.days) ? "2026-01-01" : null,
    }));
  const chose = (outfit: Outfit, highest: number) => ({ outfit, highest });
  it("is the cap, then the newest one earned", () => {
    expect(outfitToWear(having(), null)).toBe("cap");
    expect(outfitToWear(having(3, 7), null)).toBe("street");
  });
  it("keeps a choice until a higher badge is earned", () => {
    expect(outfitToWear(having(3, 7), chose("cozy", 7))).toBe("cozy");
    expect(outfitToWear(having(3, 7), chose("cap", 7))).toBe("cap");
    expect(outfitToWear(having(3, 7, 14), chose("cap", 7))).toBe("dj");
  });
  it("drops an outfit whose badge is gone", () => {
    expect(outfitToWear(having(3), chose("street", 7))).toBe("cozy");
    expect(outfitToWear(having(), chose("street", 7))).toBe("cap");
    expect(outfitToWear(having(3), chose("cozy", 7))).toBe("cozy");
  });
});
