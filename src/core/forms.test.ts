import { describe, expect, it } from "vitest";
import {
  validateExpense,
  validateIncome,
  validateNickname,
  validateReserve,
  validateSavings,
  validateUntil,
} from "./forms";

const expense = {
  date: "2026-01-05",
  amount: "45.50",
  category: "Food",
  note: "  lunch ",
  wallet: "GCash",
};
const income = {
  date: "2026-01-05",
  amount: "1,000",
  note: " 1st give ",
  wallet: "Maya",
};
const fields = (r: { ok: true } | { ok: false; errors: object }) =>
  r.ok ? [] : Object.keys(r.errors);

describe("validateExpense", () => {
  it("returns clean values", () =>
    expect(validateExpense(expense)).toEqual({
      ok: true,
      value: {
        date: "2026-01-05",
        amount: 4550,
        category: "Food",
        note: "lunch",
        wallet: "GCash",
      },
    }));
  it.each([
    ["amount", { amount: "0" }],
    ["amount", { amount: "x" }],
    ["date", { date: "" }],
    ["date", { date: "2026-02-30" }],
    ["category", { category: "" }],
    ["wallet", { wallet: "PayPal" }],
    ["category", { category: "toString" }],
    ["note", { note: "x".repeat(201) }],
  ])("flags a bad %s in %j", (field, over) =>
    expect(fields(validateExpense({ ...expense, ...over }))).toEqual([field]),
  );
});

describe("validateNickname", () => {
  it.each([
    ["  Kai ", "Kai"],
    ["Kai  Dela\n Cruz", "Kai Dela Cruz"],
    ["ñ", "ñ"],
    ["🐱", "🐱"],
    ["x".repeat(20), "x".repeat(20)],
    ["🐱".repeat(20), "🐱".repeat(20)],
  ])("accepts %j", (text, value) =>
    expect(validateNickname(text)).toEqual({ ok: true, value }),
  );
  it.each(["", "   ", "\u200b", "x".repeat(21), "🐱".repeat(21)])(
    "refuses %j",
    (text) => expect(fields(validateNickname(text))).toEqual(["nickname"]),
  );
});

describe("validateIncome", () => {
  it("returns clean values", () =>
    expect(validateIncome(income, "2026-01-05")).toEqual({
      ok: true,
      value: {
        date: "2026-01-05",
        amount: 100000,
        note: "1st give",
        wallet: "Maya",
      },
    }));
  it.each([
    ["amount", { amount: "0" }],
    ["date", { date: "2026-01-06" }],
    ["date", { date: "x" }],
    ["note", { note: "x".repeat(201) }],
  ])("flags a bad %s in %j", (field, over) =>
    expect(
      fields(validateIncome({ ...income, ...over }, "2026-01-05")),
    ).toEqual([field]),
  );
});

it("validateReserve needs a name and an amount", () => {
  expect(validateReserve({ name: " Rent ", amount: "2000" })).toEqual({
    ok: true,
    value: { name: "Rent", amount: 200000 },
  });
  expect(fields(validateReserve({ name: " ", amount: "" }))).toEqual([
    "name",
    "amount",
  ]);
  expect(
    fields(validateReserve({ name: "x".repeat(61), amount: "1" })),
  ).toEqual(["name"]);
});
it.each([
  ["2026-01-08", "a day ahead"],
  ["2025-12-01", "a day already gone"],
])("validateReserve keeps %s, %s", (due) =>
  expect(validateReserve({ name: "Rent", amount: "1", due })).toEqual({
    ok: true,
    value: { name: "Rent", amount: 100, due },
  }),
);
it("validateReserve leaves an empty due day out and refuses an impossible one", () => {
  const result = validateReserve({ name: "Rent", amount: "1", due: "" });
  expect(result.ok && "due" in result.value).toBe(false);
  expect(
    fields(validateReserve({ name: "Rent", amount: "1", due: "2026-02-30" })),
  ).toEqual(["due"]);
});
it("validateSavings treats empty as zero", () => {
  expect(validateSavings("")).toEqual({ ok: true, value: 0 });
  expect(validateSavings("50")).toEqual({ ok: true, value: 5000 });
  expect(validateSavings("-1").ok).toBe(false);
});
it("validateUntil allows today but not the past or more than two years", () => {
  expect(validateUntil("2026-01-05", "2026-01-05")).toEqual({
    ok: true,
    value: "2026-01-05",
  });
  for (const bad of ["2026-01-04", "2028-02-01", "", "2026-02-30"])
    expect(validateUntil(bad, "2026-01-05").ok).toBe(false);
});
