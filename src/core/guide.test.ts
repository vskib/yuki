import { describe, expect, it } from "vitest";
import { dashboardSays, moneySays } from "./guide";
import type { AppData, Category, Expense, Plan, Wallet } from "./types";

const TODAY = "2026-01-12";
let ids = 0;
const spent = (
  day: number,
  pesos: number,
  category: Category = "Food",
  note = "",
  wallet: Wallet = "Cash",
): Expense => ({
  id: `e${ids++}`,
  date: `2026-01-${String(day).padStart(2, "0")}`,
  amount: pesos * 100,
  category,
  note,
  wallet,
  createdAt: 1,
});
const plan = (over: Partial<Plan> = {}): Plan => ({
  until: "2026-01-21",
  setAside: [],
  savings: 0,
  waiting: [],
  ...over,
});
const data = (over: Partial<AppData> = {}): AppData => ({
  plan: plan(),
  incomes: [
    {
      id: "i",
      date: "2026-01-01",
      amount: 100000,
      note: "",
      wallet: "Cash",
      createdAt: 1,
    },
  ],
  expenses: [],
  transfers: [],
  ...over,
});

describe("on the Dashboard", () => {
  const says = (over: Partial<AppData>) => dashboardSays(data(over), TODAY);

  it("says nothing while all is well", () => {
    expect(says({ expenses: [spent(11, 50), spent(12, 20)] })).toBeNull();
    expect(says({ expenses: [spent(1, 5)] })).toBeNull();
  });
  it("gives today's own limit when the money runs out early", () =>
    // 1000 - 500 = 500 left for 10 days, at 250 a day.
    expect(says({ expenses: [spent(11, 500)] })).toEqual({
      mood: "worried",
      text: "Let's slow down. Keep to about ₱50.00 a day and you'll reach Jan 21.",
    }));
  it("starts from tomorrow when today is already over", () =>
    // 410 left for the 9 days after today.
    expect(says({ expenses: [spent(11, 500), spent(12, 90)] })).toEqual({
      mood: "worried",
      text: "Let's slow down. From tomorrow, keep to about ₱45.55 a day and you'll reach Jan 21.",
    }));
  it("says how much is missing", () =>
    expect(says({ expenses: [spent(12, 1200)] })).toMatchObject({
      mood: "worried",
      text: expect.stringContaining("₱200.00 short"),
    }));
  it("explains itself between the first money and the first expense", () => {
    expect(says({})).toEqual({
      mood: "wave",
      text: "Log what you buy, and I'll show where your money goes.",
    });
    expect(says({ incomes: [] })).toBeNull();
  });
});

describe("on Money", () => {
  const says = (over: Partial<AppData> = {}) => moneySays(data(over), TODAY);
  const bill = (due?: string) =>
    plan({ setAside: [{ id: "b", name: "Boarding", amount: 20000, due }] });

  it("puts a wallet below zero first", () =>
    expect(
      says({
        plan: bill("2026-01-12"),
        expenses: [spent(12, 5, "Food", "", "GCash")],
      }),
    ).toMatchObject({
      mood: "worried",
      text: "Your GCash is below zero. Tap it and enter what it really has.",
    }));
  it.each([
    ["2026-01-10", "worried", "2 days overdue"],
    ["2026-01-12", "alert", "due today"],
    ["2026-01-13", "alert", "due tomorrow"],
  ])("reminds of a bill due %s", (due, mood, when) =>
    expect(says({ plan: bill(due) })).toEqual({
      mood,
      text: `Boarding: ${when}. Tap Paid once you've paid it.`,
    }),
  );
  it("says nothing while all is well", () => {
    expect(says()).toBeNull();
    expect(says({ plan: bill("2026-01-14") })).toBeNull();
  });
  it("asks for money, then for a day", () => {
    expect(says({ incomes: [] })).toMatchObject({ mood: "wave" });
    expect(says({ plan: null })).toMatchObject({
      mood: "alert",
      text: "Choose how long your money should last, below.",
    });
  });
  it("asks about money that is still coming", () =>
    expect(
      says({
        plan: plan({ waiting: [{ id: "w", name: "2nd give", amount: 1 }] }),
      }),
    ).toEqual({
      mood: "cool",
      text: "Did 2nd give come? Tap Arrived and I'll count it.",
    }));
  it("says how much is missing", () =>
    expect(says({ plan: plan({ savings: 150000 }) })).toMatchObject({
      mood: "worried",
      text: expect.stringContaining("₱500.00 short"),
    }));
});
