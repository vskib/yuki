import { describe, expect, it } from "vitest";
import { MAX_BACKUP_BYTES, createBackup, parseBackup } from "./backup";
import type { AppData } from "./types";

const data: AppData = {
  plan: {
    until: "2026-01-14",
    setAside: [{ id: "f1", name: "Boarding", amount: 800000 }],
    savings: 5000,
    waiting: [{ id: "w1", name: "2nd give", amount: 50000 }],
  },
  incomes: [
    {
      id: "i1",
      date: "2026-01-05",
      amount: 50000,
      note: "1st give",
      wallet: "GCash",
      createdAt: 1,
    },
    {
      id: "i2",
      date: "2026-01-07",
      amount: 100,
      note: "",
      wallet: "GCash",
      createdAt: 3,
    },
  ],
  expenses: [
    {
      id: "e1",
      date: "2026-01-05",
      amount: 4550,
      category: "Food",
      note: "lunch",
      wallet: "GCash",
      createdAt: 1,
    },
    {
      id: "e2",
      date: "2026-01-06",
      amount: 1300,
      category: "Load/Data",
      note: "",
      wallet: "GCash",
      createdAt: 2,
    },
  ],
  transfers: [
    {
      id: "t1",
      date: "2026-01-06",
      amount: 500,
      from: "GCash",
      to: "Cash",
      createdAt: 4,
    },
  ],
};
const good = () => JSON.parse(createBackup(data, new Date(0)));
const parse = (o: unknown) => parseBackup(JSON.stringify(o));

it("round-trips a backup", () =>
  expect(parse(good())).toEqual({ ok: true, data }));
it("round-trips an empty app", () => {
  const empty: AppData = {
    plan: null,
    incomes: [],
    expenses: [],
    transfers: [],
  };
  expect(parseBackup(createBackup(empty, new Date(0)))).toEqual({
    ok: true,
    data: empty,
  });
});
it("round-trips money added before a last day is chosen", () => {
  const noPlan = { ...data, plan: null };
  expect(parseBackup(createBackup(noPlan, new Date(0)))).toEqual({
    ok: true,
    data: noPlan,
  });
});
const withDue = (due: unknown): any => {
  const b = good();
  b.plan.setAside[0].due = due;
  return b;
};
it("keeps the day a bill is due", () => {
  const result = parse(withDue("2026-01-08"));
  expect(result.ok && result.data.plan?.setAside).toEqual([
    { id: "f1", name: "Boarding", amount: 800000, due: "2026-01-08" },
  ]);
});
it.each(["2026-02-30", "", null, 5])("rejects a bill due on %j", (due) =>
  expect(parse(withDue(due)).ok).toBe(false),
);
it("drops a due day on money being waited for", () => {
  const b = good();
  b.plan.waiting[0].due = "2026-01-08";
  expect(parse(b)).toEqual({ ok: true, data });
});
const withUtang = (): any => ({
  ...data,
  plan: {
    ...data.plan!,
    utang: [
      {
        id: "u1",
        kind: "borrowed",
        name: "Ana",
        amount: 50000,
        date: "2026-01-05",
        wallet: "GCash",
        createdAt: 5,
        payments: [
          {
            id: "p1",
            date: "2026-01-06",
            amount: 20000,
            wallet: "Cash",
            createdAt: 6,
          },
        ],
      },
      {
        id: "u2",
        kind: "lent",
        name: "Ben",
        amount: 100,
        date: "2025-12-01",
        wallet: null,
        createdAt: 7,
        payments: [],
      },
    ],
  },
});
it("round-trips utang, and drops unknown fields in it", () => {
  const b = JSON.parse(createBackup(withUtang(), new Date(0)));
  b.plan.utang[0].evil = 1;
  b.plan.utang[0].payments[0].evil = 1;
  expect(parse(b)).toEqual({ ok: true, data: withUtang() });
});
it.each<[string, (u: any[]) => void]>([
  ["is not a list of records", (u) => (u[0] = null)],
  ["has an unknown kind", (u) => (u[0].kind = "stolen")],
  ["has no name", (u) => (u[0].name = " ")],
  ["has no amount", (u) => (u[0].amount = 0)],
  ["has a bad date", (u) => (u[0].date = "2026-02-30")],
  ["has an unknown wallet", (u) => (u[0].wallet = "PayPal")],
  ["repeats an id", (u) => (u[1].id = "u1")],
  ["has no payments list", (u) => delete u[0].payments],
  ["was paid from nowhere", (u) => (u[0].payments[0].wallet = null)],
  ["was paid too much", (u) => (u[0].payments[0].amount = 50001)],
  ["repeats a payment", (u) => u[0].payments.push(u[0].payments[0])],
])("rejects utang that %s", (_, spoil) => {
  const b = JSON.parse(createBackup(withUtang(), new Date(0)));
  spoil(b.plan.utang);
  expect(parse(b)).toEqual({
    ok: false,
    errors: ["The plan has an invalid utang."],
  });
});
it("round-trips a nickname", () => {
  const named = { ...data, nickname: "Kai 🐱" };
  expect(parseBackup(createBackup(named, new Date(0)))).toEqual({
    ok: true,
    data: named,
  });
});
it.each([[""], ["x".repeat(21)], [5], [null]])(
  "rejects the nickname %j",
  (nickname) =>
    expect(parse({ ...good(), nickname })).toEqual({
      ok: false,
      errors: ["The nickname is not valid."],
    }),
);
it("drops unknown fields", () => {
  const b = good();
  b.expenses[0].evil = 1;
  b.incomes[0].evil = 1;
  b.plan.evil = 1;
  expect(parse(b)).toEqual({ ok: true, data });
});
const withoutWallet = ({ wallet: _, ...rest }: any) => rest;
const inCash = <T extends object>(r: T) => ({ ...r, wallet: "Cash" });
it("reads a version 3 backup, putting everything in cash", () => {
  const old = {
    ...good(),
    version: 3,
    transfers: undefined,
    incomes: data.incomes.map(withoutWallet),
    expenses: data.expenses.map(withoutWallet),
  };
  expect(parse(old)).toEqual({
    ok: true,
    data: {
      ...data,
      incomes: data.incomes.map(inCash),
      expenses: data.expenses.map(inCash),
      transfers: [],
    },
  });
});
it("reads a version 2 backup, keeping its bills and savings", () => {
  const plan = {
    startDate: "2026-01-05",
    allowance: 100,
    frequency: "weekly",
    fixedCosts: data.plan!.setAside,
    savingsGoal: 5000,
  };
  const old = {
    ...good(),
    version: 2,
    incomes: undefined,
    transfers: undefined,
    plan,
    expenses: data.expenses.map(withoutWallet),
  };
  expect(parse(old)).toEqual({
    ok: true,
    data: {
      plan: {
        until: null,
        setAside: data.plan!.setAside,
        savings: 5000,
        waiting: [],
      },
      incomes: [],
      expenses: data.expenses.map(inCash),
      transfers: [],
    },
  });
});

describe("rejects the whole file when", () => {
  const cases: [string, (b: any) => void][] = [
    [
      "the app name differs",
      (b) => {
        b.app = "other";
      },
    ],
    [
      "the version is newer",
      (b) => {
        b.version = 5;
      },
    ],
    [
      "it came from the semester version",
      (b) => {
        b.version = 1;
      },
    ],
    [
      "expenses is missing",
      (b) => {
        delete b.expenses;
      },
    ],
    [
      "plan is missing",
      (b) => {
        delete b.plan;
      },
    ],
    [
      "an expense is null",
      (b) => {
        b.expenses[1] = null;
      },
    ],
    [
      "an amount is fractional",
      (b) => {
        b.expenses[1].amount = 10.5;
      },
    ],
    [
      "an amount is a string",
      (b) => {
        b.expenses[1].amount = "1300";
      },
    ],
    [
      "an amount is zero",
      (b) => {
        b.expenses[1].amount = 0;
      },
    ],
    [
      "an amount is negative",
      (b) => {
        b.expenses[1].amount = -1;
      },
    ],
    [
      "an amount is too large",
      (b) => {
        b.expenses[1].amount = 1e15;
      },
    ],
    [
      "a date does not exist",
      (b) => {
        b.expenses[1].date = "2026-02-30";
      },
    ],
    [
      "a category is unknown",
      (b) => {
        b.expenses[1].category = "Drinks";
      },
    ],
    [
      "a note is too long",
      (b) => {
        b.expenses[1].note = "x".repeat(201);
      },
    ],
    [
      "a note is missing",
      (b) => {
        delete b.expenses[1].note;
      },
    ],
    [
      "an id is empty",
      (b) => {
        b.expenses[1].id = "";
      },
    ],
    [
      "ids repeat",
      (b) => {
        b.expenses[1].id = "e1";
      },
    ],
    [
      "createdAt is missing",
      (b) => {
        delete b.expenses[1].createdAt;
      },
    ],
    [
      "the last day is invalid",
      (b) => {
        b.plan.until = "2026-02-30";
      },
    ],
    [
      "savings are negative",
      (b) => {
        b.plan.savings = -1;
      },
    ],
    [
      "a bill is bad",
      (b) => {
        b.plan.setAside[0].amount = null;
      },
    ],
    [
      "bill ids repeat",
      (b) => {
        b.plan.setAside.push(b.plan.setAside[0]);
      },
    ],
    [
      "waiting is missing",
      (b) => {
        delete b.plan.waiting;
      },
    ],
    [
      "a wallet is unknown",
      (b) => {
        b.expenses[1].wallet = "PayPal";
      },
    ],
    [
      "a wallet is missing",
      (b) => {
        delete b.incomes[1].wallet;
      },
    ],
    [
      "transfers is missing",
      (b) => {
        delete b.transfers;
      },
    ],
    [
      "a transfer goes nowhere",
      (b) => {
        b.transfers[0].to = "GCash";
      },
    ],
    [
      "a transfer amount is zero",
      (b) => {
        b.transfers[0].amount = 0;
      },
    ],
    [
      "incomes is missing",
      (b) => {
        delete b.incomes;
      },
    ],
    [
      "an income is fractional",
      (b) => {
        b.incomes[1].amount = 1.5;
      },
    ],
    [
      "an income date does not exist",
      (b) => {
        b.incomes[1].date = "2026-02-30";
      },
    ],
    [
      "income ids repeat",
      (b) => {
        b.incomes[1].id = "i1";
      },
    ],
  ];
  it.each(cases)("%s", (_name, damage) => {
    const b = good();
    damage(b);
    const r = parse(b);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
  });
  it.each(["", "{", "null", "[]", '"x"', "5"])("the text is %j", (t) =>
    expect(parseBackup(t).ok).toBe(false),
  );
  it("it is too large", () =>
    expect(parseBackup(" ".repeat(MAX_BACKUP_BYTES + 1)).ok).toBe(false));
  it("says which expense is wrong", () => {
    const b = good();
    b.expenses[1].amount = 0;
    const r = parse(b);
    expect(!r.ok && r.errors[0]).toMatch(/Expense 2/);
  });
});
