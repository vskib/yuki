import { describe, expect, it } from "vitest";
import { dashboardSays, historySays, moneySays } from "./guide";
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
  const says = (over: Partial<AppData>, length = 7) =>
    dashboardSays(data(over), TODAY, length);

  it("names the biggest category", () =>
    expect(
      says({ expenses: [spent(11, 50), spent(12, 20, "Transport")] }),
    ).toEqual({
      mood: "cool",
      text: "Food takes the most. Slide across the bars to see each day.",
    }));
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
  it("does not praise spending more than before", () =>
    expect(
      says({ expenses: [spent(1, 5), spent(2, 200), spent(12, 10)] }, 5),
    ).toMatchObject({ mood: "cool" }));
  it("praises spending less than before", () =>
    expect(
      says({ expenses: [spent(1, 5), spent(6, 200), spent(12, 10)] }, 5),
    ).toEqual({
      mood: "love",
      text: "Less than the 5 days before. Nice work! Food is still your biggest.",
    }));
  it("asks about days without spending", () =>
    expect(says({ expenses: [spent(1, 5)] })).toEqual({
      mood: "cool",
      text: "Nothing spent in 7 days. Did you forget to log something?",
    }));
  it("explains itself before the first expense", () =>
    expect(says({})).toEqual({
      mood: "wave",
      text: "Log what you buy, and I'll show where your money goes.",
    }));
});

describe("on History", () => {
  const says = (expenses: Expense[], filtering = false, found = 0) =>
    historySays(expenses, TODAY, filtering, found);

  it("helps when nothing is found", () =>
    expect(says([spent(12, 5)], true, 0)).toMatchObject({
      mood: "think",
      text: "I can't find that. Try fewer words, or tap Clear.",
    }));
  it("is glad when something is found", () =>
    expect(says([spent(12, 5)], true, 1).mood).toBe("happy"));
  it("asks about today", () =>
    expect(says([spent(11, 5)])).toMatchObject({
      mood: "wave",
      text: "Nothing logged today yet. Did you buy anything?",
    }));
  it("names the biggest of the last 7 days", () =>
    expect(
      says([
        spent(12, 5),
        spent(6, 120, "Food", "Milk tea"),
        spent(5, 900, "Personal", "Shoes"),
        spent(13, 999, "Other", "Tomorrow"),
      ]),
    ).toEqual({
      mood: "cool",
      text: "Biggest in 7 days: Milk tea, ₱120.00. Tap any to fix it.",
    }));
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
  it("leaves a later bill for later", () =>
    expect(says({ plan: bill("2026-01-14") })).toEqual({
      mood: "happy",
      text: "All in order. ₱200.00 is safe for your bills.",
    }));
  it("has no bills to praise when there are none", () =>
    expect(says().text).toBe(
      "All in order. Tap a wallet if it has a different amount.",
    ));
  it("asks for money, then for a day", () => {
    expect(says({ incomes: [] })).toMatchObject({ mood: "wave" });
    expect(says({ plan: null })).toMatchObject({
      mood: "alert",
      text: "Choose how long your money should last, below.",
    });
  });
  it("asks about money that is still coming, then cheers for a goal", () => {
    const goals = [
      { id: "d", name: "Bag", target: 1000, saved: 1000 },
      { id: "g", name: "Shoes", target: 1000, saved: 599 },
    ];
    expect(
      says({
        plan: plan({
          waiting: [{ id: "w", name: "2nd give", amount: 1 }],
          goals,
        }),
      }).text,
    ).toBe("Did 2nd give come? Tap Arrived and I'll count it.");
    expect(says({ plan: plan({ goals }) })).toEqual({
      mood: "love",
      text: "Shoes is 59% there. Keep going!",
    });
  });
  it("says how much is missing", () =>
    expect(says({ plan: plan({ savings: 150000 }) })).toMatchObject({
      mood: "worried",
      text: expect.stringContaining("₱500.00 short"),
    }));
});
