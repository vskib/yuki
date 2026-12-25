import { describe, expect, it } from "vitest";
import { computeBudget, firstDay, isCounted, overspend } from "./budget";
import { spendingReport } from "./insights";
import type { AppData, Expense, Income, Utang, UtangPayment } from "./types";
import {
  heldForUtang,
  owedOn,
  owedReply,
  utangTotals,
  validatePayment,
  validateUtang,
  writeOff,
} from "./utang";
import { walletBalances } from "./wallets";

const today = "2026-01-05";
/** Records are made in the order these are called. */
let n = 0;
const got = (amount: number, date = today): Income => ({
  id: `i${n}`,
  date,
  amount,
  note: "",
  wallet: "Cash",
  createdAt: ++n,
});
const spend = (amount: number, date = today): Expense => ({
  ...got(amount, date),
  category: "Food",
});
const paid = (amount: number, date = today): UtangPayment => {
  const { note: _, ...rest } = got(amount, date);
  return rest;
};
const utang = (
  kind: Utang["kind"],
  amount: number,
  over: Partial<Utang> = {},
): Utang => ({
  id: `u${n}`,
  kind,
  name: "Ana",
  amount,
  date: today,
  wallet: "Cash",
  createdAt: ++n,
  payments: [],
  ...over,
});
/** ₱1,000 to last 10 days. */
const first = got(100000);
const data = (list: Utang[], over: Partial<AppData> = {}): AppData => ({
  plan: {
    until: "2026-01-14",
    setAside: [],
    savings: 0,
    waiting: [],
    utang: list,
  },
  incomes: [first],
  expenses: [],
  transfers: [],
  ...over,
});
const active = (d: AppData, day = today) => {
  const b = computeBudget(d, day);
  if (b.status !== "active") throw new Error(b.status);
  // The wallets must always hold exactly what the budget thinks there is.
  const wallets = Object.values(walletBalances(d, day)).reduce((a, x) => a + x);
  expect(wallets).toBe(b.moneyLeft + b.held);
  return b;
};

describe("lending", () => {
  it("spreads what was lent over the days left instead of hitting today", () => {
    const d = data([utang("lent", 20000)]);
    expect(active(d)).toMatchObject({
      moneyLeft: 80000,
      dailyLimit: 8000,
      safeToday: 8000,
      spentToday: 0,
    });
    expect(spendingReport(d.expenses, today, 7).total).toBe(0);
  });
  it("counts again as it is paid back", () => {
    const lent = utang("lent", 20000, { payments: [paid(5000)] });
    expect(active(data([lent])).moneyLeft).toBe(85000);
    expect(owedOn(lent)).toBe(15000);
    lent.payments.push(paid(15000));
    expect(active(data([lent])).dailyLimit).toBe(10000);
  });
  it("moves nothing when it was lent before, until it is paid back", () => {
    const lent = utang("lent", 20000, { wallet: null, date: "2025-12-01" });
    expect(active(data([lent])).moneyLeft).toBe(100000);
    lent.payments.push(paid(20000));
    expect(active(data([lent])).moneyLeft).toBe(120000);
  });
  it("ignores money lent before the first money, as it does expenses", () =>
    expect(
      active(data([utang("lent", 20000, { date: "2026-01-04" })])).moneyLeft,
    ).toBe(100000));
});

describe("borrowing", () => {
  it("can be spent right away", () =>
    expect(active(data([utang("borrowed", 50000)]))).toMatchObject({
      moneyLeft: 150000,
      dailyLimit: 15000,
      held: 0,
    }));
  it("spending borrowed money is not spending more than there is", () =>
    expect(
      overspend(
        active(data([utang("borrowed", 50000)], { expenses: [spend(120000)] })),
      )?.kind,
    ).toBe("today"));
  it("is held from the next money, and only the rest raises the daily amount", () => {
    const d = data([utang("borrowed", 50000)]);
    d.incomes.push(got(100000));
    expect(active(d)).toMatchObject({ held: 50000, moneyLeft: 200000 });
  });
  it("holds only as much as arrived, and more later", () => {
    const d = data([utang("borrowed", 50000)]);
    d.incomes.push(got(20000));
    expect(active(d).held).toBe(20000);
    d.incomes.push(got(40000));
    expect(active(d).held).toBe(50000);
  });
  it("paying back held money changes nothing else", () => {
    const debt = utang("borrowed", 50000);
    const d = data([debt]);
    d.incomes.push(got(30000));
    const before = active(d);
    debt.payments.push(paid(20000));
    const after = active(d);
    expect(after.moneyLeft).toBe(before.moneyLeft);
    expect(after.held).toBe(10000);
  });
  it("holds the rest in full when part was paid before new money came", () => {
    const debt = utang("borrowed", 50000);
    debt.payments.push(paid(20000));
    const d = data([debt]);
    d.incomes.push(got(100000));
    expect(active(d).held).toBe(30000);
  });
  it("fills the oldest utang first and never holds the same peso twice", () => {
    const ana = utang("borrowed", 30000);
    const ben = utang("borrowed", 30000, { id: "ben", name: "Ben" });
    const d = data([ben, ana]);
    d.incomes.push(got(40000));
    expect(heldForUtang(d, today)).toEqual(
      new Map([
        [ana.id, 30000],
        ["ben", 10000],
      ]),
    );
    ana.payments.push(paid(30000));
    expect(heldForUtang(d, today).get("ben")).toBe(10000);
    expect(active(d).held).toBe(10000);
  });
  it("is not held from money dated before it, or already recorded", () => {
    const late = got(20000, "2026-01-04");
    const debt = utang("borrowed", 50000);
    expect(active(data([debt], { incomes: [first, late] })).held).toBe(0);
    expect(
      active(data([debt], { incomes: [first, { ...late, createdAt: n + 1 }] }))
        .held,
    ).toBe(0);
  });
  it("writing down an old utang moves nothing and is held from the next money", () => {
    const d = data([
      utang("borrowed", 50000, { wallet: null, date: "2025-12-01" }),
    ]);
    expect(active(d)).toMatchObject({ moneyLeft: 100000, held: 0 });
    d.incomes.push(got(60000));
    expect(active(d)).toMatchObject({ moneyLeft: 110000, held: 50000 });
  });
  it("is not held from money someone paid back", () =>
    expect(
      active(
        data([
          utang("borrowed", 50000),
          utang("lent", 20000, { payments: [paid(20000)] }),
        ]),
      ).held,
    ).toBe(0));
  it("can be the first money there is", () => {
    const d = data([utang("borrowed", 50000)], { incomes: [] });
    expect(firstDay(d)).toBe(today);
    expect(isCounted(today, d)).toBe(true);
    expect(active(d).dailyLimit).toBe(5000);
  });
  it("lending alone is not money", () =>
    expect(
      computeBudget(data([utang("lent", 100)], { incomes: [] }), today).status,
    ).toBe("no-money"));
});

describe("writeOff", () => {
  const apply = (d: AppData, u: Utang): AppData => {
    const { left, expense, income } = writeOff(u);
    return {
      ...d,
      plan: { ...d.plan!, utang: left ? [left] : [] },
      expenses: [...d.expenses, ...(expense ? [{ ...expense, id: "x" }] : [])],
      incomes: [...d.incomes, ...(income ? [{ ...income, id: "x" }] : [])],
    };
  };
  it("money not coming back becomes spending on the day it was lent, and today is unchanged", () => {
    const lent = utang("lent", 20000);
    lent.payments.push(paid(5000, "2026-01-06"));
    const d = data([lent]);
    const after = apply(d, lent);
    const { moneyLeft, held, dailyLimit, safeToday } = active(d, "2026-01-07");
    expect(active(after, "2026-01-07")).toMatchObject({
      moneyLeft,
      held,
      dailyLimit,
      safeToday,
    });
    expect(after.expenses).toMatchObject([
      { amount: 15000, date: today, category: "Other", note: "Utang: Ana" },
    ]);
    expect(owedOn(after.plan!.utang![0]!)).toBe(0);
  });
  it("an utang that is forgiven becomes ordinary money", () => {
    const debt = utang("borrowed", 50000);
    const d = data([debt]);
    const after = apply(d, debt);
    expect(after.plan!.utang).toEqual([]);
    expect(active(after)).toEqual(active(d));
    expect(after.incomes[1]).toMatchObject({ amount: 50000, note: "From Ana" });
  });
  it("forgiving one utang holds nothing for another", () => {
    const ana = utang("borrowed", 50000);
    const ben = utang("borrowed", 30000, { id: "ben", name: "Ben" });
    const d = data([ben]);
    const after = apply(d, ben);
    after.plan!.utang = [ana];
    d.plan!.utang = [ana, ben];
    expect(active(after)).toEqual(active(d));
  });
  it("only closes an utang that moved nothing", () =>
    expect(writeOff(utang("lent", 20000, { wallet: null }))).toEqual({
      left: null,
    }));
});

it("adds up both sides, leaving out what is settled", () => {
  const d = data([
    utang("borrowed", 50000),
    utang("lent", 20000, { name: "Ben", payments: [paid(5000)] }),
    utang("lent", 100, { payments: [paid(100)] }),
  ]);
  expect(utangTotals(d.plan)).toEqual({ owe: 50000, owed: 15000 });
  expect(utangTotals(null)).toEqual({ owe: 0, owed: 0 });
  expect(owedReply(d.plan).text).toBe(
    "You owe ₱500.00: Ana ₱500.00. You're owed ₱150.00: Ben ₱150.00.",
  );
  expect(owedReply(null).text).toBe("No utang right now, on either side.");
});

describe("forms", () => {
  const draft = {
    kind: "lent",
    name: " Ben ",
    amount: "200",
    date: today,
    wallet: "GCash",
    before: false,
  } as const;
  it("reads a new utang", () => {
    const value = {
      kind: "lent",
      name: "Ben",
      amount: 20000,
      date: today,
      wallet: "GCash",
    };
    expect(validateUtang(draft, today)).toEqual({ ok: true, value });
    expect(validateUtang({ ...draft, before: true }, today)).toEqual({
      ok: true,
      value: { ...value, wallet: null },
    });
  });
  it.each([
    ["name", { name: " " }],
    ["amount", { amount: "0" }],
    ["date", { date: "2026-01-06" }],
    ["date", { date: "" }],
  ])("needs a proper %s", (field, over) => {
    const result = validateUtang({ ...draft, ...over }, today);
    expect(!result.ok && Object.keys(result.errors)).toEqual([field]);
  });
  it("a payment cannot be more than is owed, before it, or in the future", () => {
    const debt = utang("borrowed", 50000, { payments: [paid(20000)] });
    const pay = { amount: "300", date: today, wallet: "Maya" };
    expect(validatePayment(pay, debt, today)).toEqual({
      ok: true,
      value: { amount: 30000, date: today, wallet: "Maya" },
    });
    for (const bad of [
      { amount: "300.01" },
      { amount: "0" },
      { date: "2026-01-04" },
      { date: "2026-01-06" },
    ])
      expect(validatePayment({ ...pay, ...bad }, debt, today).ok).toBe(false);
  });
});
