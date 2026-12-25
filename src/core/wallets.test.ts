import { describe, expect, it } from "vitest";
import type { AppData, Expense, Income, Transfer, Wallet } from "./types";
import {
  lastWallet,
  validateTransfer,
  walletBalances,
  walletCorrection,
} from "./wallets";

let n = 0;
const got = (date: string, amount: number, wallet: Wallet): Income => ({
  id: `i${n++}`,
  date,
  amount,
  note: "",
  wallet,
  createdAt: n,
});
const spend = (date: string, amount: number, wallet: Wallet): Expense => ({
  id: `e${n++}`,
  date,
  amount,
  note: "",
  category: "Food",
  wallet,
  createdAt: n,
});
const move = (
  date: string,
  amount: number,
  from: Wallet,
  to: Wallet,
): Transfer => ({ id: `t${n++}`, date, amount, from, to, createdAt: n });
const data = (over: Partial<AppData>): AppData => ({
  plan: null,
  incomes: [],
  expenses: [],
  transfers: [],
  ...over,
});
const today = "2026-01-10";

describe("walletBalances", () => {
  it("starts at zero", () =>
    expect(walletBalances(data({}), today)).toEqual({
      Cash: 0,
      GCash: 0,
      Maya: 0,
      GoTyme: 0,
    }));
  it("adds money, takes spending, and moves transfers", () => {
    const d = data({
      incomes: [
        got("2026-01-05", 50000, "GCash"),
        got("2026-01-05", 10000, "Cash"),
      ],
      expenses: [spend("2026-01-06", 2000, "GCash")],
      transfers: [move("2026-01-07", 15000, "GCash", "Maya")],
    });
    expect(walletBalances(d, today)).toEqual({
      Cash: 10000,
      GCash: 33000,
      Maya: 15000,
      GoTyme: 0,
    });
  });
  it("leaves out later days and spending from before the first money", () => {
    const d = data({
      incomes: [got("2026-01-05", 10000, "Cash")],
      expenses: [
        spend("2026-01-04", 1, "Cash"),
        spend("2026-01-11", 1, "Cash"),
      ],
    });
    expect(walletBalances(d, today).Cash).toBe(10000);
  });
});

describe("walletCorrection", () => {
  const d = data({ incomes: [got("2026-01-05", 10000, "Maya")] });
  it("is money when there is more, spending when there is less, nothing when equal", () => {
    expect(walletCorrection(d, "Maya", 12500, today)).toBe(2500);
    expect(walletCorrection(d, "Maya", 0, today)).toBe(-10000);
    expect(walletCorrection(d, "Maya", 10000, today)).toBe(0);
  });
  it("allows for today's spending that the very first money makes count", () => {
    const first = data({ expenses: [spend(today, 5000, "Cash")] });
    const amount = walletCorrection(first, "Cash", 30000, today);
    expect(amount).toBe(35000);
    expect(
      walletBalances({ ...first, incomes: [got(today, amount, "Cash")] }, today)
        .Cash,
    ).toBe(30000);
  });
});

it("lastWallet follows the latest expense", () => {
  expect(lastWallet([])).toBe("Cash");
  expect(
    lastWallet([
      spend("2026-01-09", 1, "Maya"),
      spend("2026-01-01", 1, "GCash"),
    ]),
  ).toBe("GCash");
});

it("validateTransfer needs two wallets and enough money", () => {
  const balances = { Cash: 0, GCash: 5000, Maya: 0, GoTyme: 0 };
  expect(
    validateTransfer({ amount: "50", from: "GCash", to: "Cash" }, balances),
  ).toEqual({ ok: true, value: { amount: 5000, from: "GCash", to: "Cash" } });
  for (const bad of [
    { amount: "50.01", from: "GCash", to: "Cash" },
    { amount: "5", from: "GCash", to: "GCash" },
    { amount: "0", from: "GCash", to: "Cash" },
    { amount: "1", from: "PayPal", to: "Cash" },
  ]) {
    expect(validateTransfer(bad, balances).ok).toBe(false);
  }
});
