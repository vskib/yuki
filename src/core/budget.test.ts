import { describe, expect, it } from "vitest";
import { computeBudget, isCounted, overspend } from "./budget";
import type { AppData, Expense, Income, Plan } from "./types";

let n = 0;
const got = (date: string, amount: number): Income => ({
  id: `i${n++}`,
  date,
  amount,
  note: "",
  wallet: "Cash",
  createdAt: n,
});
const spend = (date: string, amount: number): Expense => ({
  id: `e${n++}`,
  date,
  amount,
  category: "Food",
  note: "",
  wallet: "Cash",
  createdAt: n,
});
const plan = (over: Partial<Plan> = {}): Plan => ({
  until: "2026-01-14",
  setAside: [],
  savings: 0,
  waiting: [],
  ...over,
});
/** ₱1,000 on Monday Jan 5 to last 10 days. */
const data = (over: Partial<AppData> = {}): AppData => ({
  plan: plan(),
  incomes: [got("2026-01-05", 100000)],
  expenses: [],
  transfers: [],
  ...over,
});
const active = (d: AppData, today: string) => {
  const b = computeBudget(d, today);
  if (b.status !== "active")
    throw new Error(`expected active, got ${b.status}`);
  return b;
};

describe("computeBudget", () => {
  it("needs money first", () => {
    expect(computeBudget(data({ incomes: [] }), "2026-01-05").status).toBe(
      "no-money",
    );
    expect(computeBudget(data(), "2026-01-04").status).toBe("no-money");
  });
  it("spreads the money over every day including the last", () =>
    expect(active(data(), "2026-01-05")).toMatchObject({
      received: 100000,
      moneyLeft: 100000,
      daysLeft: 10,
      dailyLimit: 10000,
      safeToday: 10000,
    }));
  it("keeps today's limit fixed while today's spending lowers what is safe", () =>
    expect(
      active(
        data({
          expenses: [spend("2026-01-05", 1000), spend("2026-01-06", 3000)],
        }),
        "2026-01-06",
      ),
    ).toMatchObject({
      dailyLimit: 11000,
      safeToday: 8000,
      moneyLeft: 96000,
      spentToday: 3000,
    }));
  it("adds a second give to what is left, on whatever day it comes", () => {
    const incomes = [got("2026-01-05", 50000), got("2026-01-08", 50000)];
    const expenses = [spend("2026-01-06", 15000)];
    expect(active(data({ incomes, expenses }), "2026-01-07")).toMatchObject({
      received: 50000,
      dailyLimit: 4375,
    });
    expect(active(data({ incomes, expenses }), "2026-01-08")).toMatchObject({
      received: 100000,
      dailyLimit: Math.floor(85000 / 7),
    });
  });
  it("never counts money that is still being waited for", () =>
    expect(
      active(
        data({
          plan: plan({
            waiting: [{ id: "w", name: "2nd give", amount: 50000 }],
          }),
        }),
        "2026-01-05",
      ),
    ).toMatchObject({ moneyLeft: 100000, waiting: 50000 }));
  it("holds back bills and savings", () =>
    expect(
      active(
        data({
          plan: plan({
            setAside: [
              { id: "a", name: "Rent", amount: 30000 },
              { id: "b", name: "Fees", amount: 5000 },
            ],
            savings: 15000,
          }),
        }),
        "2026-01-05",
      ),
    ).toMatchObject({ held: 50000, moneyLeft: 50000, dailyLimit: 5000 }));
  it("is not changed by the day a bill is due", () => {
    const rent = { id: "a", name: "Rent", amount: 30000 };
    const on = (due?: string) =>
      active(
        data({ plan: plan({ setAside: [{ ...rent, ...(due && { due }) }] }) }),
        "2026-01-05",
      );
    expect(on("2026-01-01")).toEqual(on());
    expect(on("2026-03-01")).toEqual(on());
  });
  it("paying a bill at its set-aside amount changes nothing else", () => {
    const before = active(
      data({
        plan: plan({ setAside: [{ id: "a", name: "Rent", amount: 30000 }] }),
      }),
      "2026-01-05",
    );
    const after = active(
      data({ expenses: [spend("2026-01-05", 30000)] }),
      "2026-01-06",
    );
    expect(after.moneyLeft).toBe(before.moneyLeft);
  });
  it("counts expenses already logged for later days", () =>
    expect(
      active(data({ expenses: [spend("2026-01-10", 10000)] }), "2026-01-05"),
    ).toMatchObject({ dailyLimit: 9000, moneyLeft: 90000, spentToday: 0 }));
  it("ignores expenses from before the first money", () =>
    expect(
      active(
        data({
          expenses: [spend("2026-01-04", 999), spend("2026-01-05", 100)],
        }),
        "2026-01-06",
      ).moneyLeft,
    ).toBe(99900));
  it("rounds the limit down so it can never overspend", () => {
    expect(
      active(data({ incomes: [got("2026-01-05", 100009)] }), "2026-01-05")
        .dailyLimit,
    ).toBe(10000);
    expect(
      active(data({ plan: plan({ savings: 100001 }) }), "2026-01-05")
        .dailyLimit,
    ).toBe(-1);
  });
  it("gives the last day everything that is left", () =>
    expect(
      active(data({ expenses: [spend("2026-01-08", 40000)] }), "2026-01-14"),
    ).toMatchObject({ daysLeft: 1, dailyLimit: 60000 }));
  it("asks for a new day once the last one passes, keeping the money", () => {
    expect(
      computeBudget(
        data({ expenses: [spend("2026-01-08", 40000)] }),
        "2026-01-15",
      ),
    ).toMatchObject({ status: "no-date", moneyLeft: 60000 });
    expect(computeBudget(data({ plan: null }), "2026-01-05")).toMatchObject({
      status: "no-date",
      moneyLeft: 100000,
    });
  });
});

describe("overspend", () => {
  const check = (d: Partial<AppData>) =>
    overspend(computeBudget(data(d), "2026-01-05"));
  it("is null when on track, including exactly at the limit", () => {
    expect(check({})).toBeNull();
    expect(check({ expenses: [spend("2026-01-05", 10000)] })).toBeNull();
    expect(
      check({ expenses: [spend("2026-01-05", 10000)], incomes: [] }),
    ).toBeNull();
  });
  it("reports today", () =>
    expect(check({ expenses: [spend("2026-01-05", 10001)] })).toEqual({
      kind: "today",
      amount: 1,
    }));
  it("reports spending more than was received", () =>
    expect(check({ expenses: [spend("2026-01-05", 100500)] })).toEqual({
      kind: "money",
      amount: 500,
    }));
  it("reports dipping into bills and savings", () =>
    expect(
      check({
        plan: plan({ savings: 60000 }),
        expenses: [spend("2026-01-05", 50000)],
      }),
    ).toEqual({ kind: "held", amount: 10000 }));
});

it("isCounted starts at the first money received", () => {
  const d = data({ incomes: [got("2026-01-08", 1), got("2026-01-05", 1)] });
  expect(isCounted("2026-01-04", d)).toBe(false);
  expect(isCounted("2026-01-05", d)).toBe(true);
  expect(isCounted("2026-01-05", data({ incomes: [] }))).toBe(false);
});
