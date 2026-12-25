import { describe, expect, it } from "vitest";
import { comingUp, dueSays } from "./due";

describe("dueSays", () => {
  it.each([
    ["2026-01-05", "Due today", "soon"],
    ["2026-01-06", "Due tomorrow", "soon"],
    ["2026-01-07", "2 days left", "later"],
    ["2026-02-04", "30 days left", "later"],
    ["2026-01-04", "1 day overdue", "late"],
    ["2025-12-31", "5 days overdue", "late"],
  ])("%s seen on January 5", (due, text, when) =>
    expect(dueSays(due, "2026-01-05")).toEqual({ text, when }),
  );
});

describe("comingUp", () => {
  const bill = (id: string, amount: number, due?: string) => ({
    id,
    name: id,
    amount,
    ...(due && { due }),
  });
  it("puts the earliest first, keeps the order within a day, and leaves out bills without a day", () => {
    const { bills, total } = comingUp([
      bill("late", 100, "2026-01-20"),
      bill("undated", 9999),
      bill("first", 200, "2026-01-08"),
      bill("same", 300, "2026-01-08"),
    ]);
    expect(bills.map((b) => b.id)).toEqual(["first", "same", "late"]);
    expect(total).toBe(600);
  });
  it("is empty without dated bills", () =>
    expect(comingUp([bill("undated", 1)])).toEqual({ bills: [], total: 0 }));
});
