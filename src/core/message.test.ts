import { expect, it } from "vitest";
import { computeBudget } from "./budget";
import { pressKey } from "./keypad";
import { catSays, greeting, recapSays } from "./message";
import type { AppData, Expense } from "./types";

const spend = (amount: number): Expense[] => [
  {
    id: "e",
    date: "2026-01-05",
    amount,
    category: "Food",
    note: "",
    wallet: "Cash",
    createdAt: 1,
  },
];
const base: AppData = {
  plan: { until: "2026-01-14", setAside: [], savings: 0, waiting: [] },
  incomes: [
    {
      id: "i",
      date: "2026-01-05",
      amount: 100000,
      note: "",
      wallet: "Cash",
      createdAt: 1,
    },
  ],
  expenses: [],
  transfers: [],
};
const says = (over: Partial<AppData> = {}, today = "2026-01-05") =>
  catSays(computeBudget({ ...base, ...over }, today));

it.each([
  [0, "evening"],
  [4, "evening"],
  [5, "morning"],
  [11, "morning"],
  [12, "afternoon"],
  [17, "afternoon"],
  [18, "evening"],
  [23, "evening"],
])("at %i:00 says good %s", (hour, part) =>
  expect(greeting(new Date(2026, 0, 5, hour))).toBe(`Good ${part}`),
);
it("invites money first", () =>
  expect(says({ incomes: [] })).toMatchObject({
    mood: "happy",
    text: expect.stringMatching(/add the money/i),
  }));
it("asks for a new day when the last one passed", () =>
  expect(says({}, "2026-01-20")).toMatchObject({
    mood: "alert",
    text: expect.stringMatching(/₱1,000.00.*how long/),
  }));
it("is happy with money left", () =>
  expect(says({ expenses: spend(2000) })).toMatchObject({
    mood: "happy",
    text: expect.stringContaining("on track"),
  }));
it("turns alert at a fifth of the limit", () => {
  expect(says({ expenses: spend(7999) }).mood).toBe("happy");
  expect(says({ expenses: spend(8000) }).mood).toBe("alert");
  expect(says({ expenses: spend(10000) })).toMatchObject({
    mood: "alert",
    text: expect.stringContaining("exactly"),
  });
});
it("worries about each kind of overspending", () => {
  expect(says({ expenses: spend(10100) })).toMatchObject({
    mood: "worried",
    text: expect.stringContaining("₱1.00 over today"),
  });
  expect(says({ expenses: spend(100500) })).toMatchObject({
    mood: "worried",
    text: expect.stringContaining("₱5.00 more than the money"),
  });
  expect(says({ plan: { ...base.plan!, savings: 100100 } })).toMatchObject({
    mood: "worried",
    text: expect.stringContaining("₱1.00"),
  });
  expect(says({ expenses: spend(100500) }, "2026-01-20").mood).toBe("worried");
});
it("says when there is nothing to spend at all, and mentions money on the way", () => {
  expect(says({ plan: { ...base.plan!, savings: 100000 } }).text).toMatch(
    /nothing left/i,
  );
  expect(
    says({
      plan: {
        ...base.plan!,
        savings: 100000,
        waiting: [{ id: "w", name: "x", amount: 5000 }],
      },
    }).text,
  ).toContain("₱50.00");
});

it.each([
  ["", "5", "5"],
  ["0", "5", "5"],
  ["0", "0", "0"],
  ["5", "0", "50"],
  ["", ".", "0."],
  ["5.", ".", "5."],
  ["5.2", ".", "5.2"],
  ["5.2", "5", "5.25"],
  ["5.25", "1", "5.25"],
  ["99999999", "1", "99999999"],
  ["5.2", "back", "5."],
  ["", "back", ""],
])("keypad: %j then %s gives %j", (text, key, expected) =>
  expect(pressKey(text, key)).toBe(expected),
);
it("sums up the week, and compares it only when it can", () => {
  const recap = {
    total: 70000,
    top: { category: "Food" as const, amount: 40000 },
  };
  expect(recapSays({ ...recap, change: null })).toBe(
    "Food took the most, at ₱400.00.",
  );
  expect(recapSays({ ...recap, change: -30000 })).toBe(
    "Food took the most, at ₱400.00. So far you spent ₱300.00 less than last week. Nice work!",
  );
  expect(recapSays({ ...recap, change: 20000 })).toBe(
    "Food took the most, at ₱400.00. You spent ₱200.00 more than last week. Let's go easier next week.",
  );
  expect(recapSays({ ...recap, change: 0 })).toBe(
    "Food took the most, at ₱400.00. So far you spent the same as last week.",
  );
});
