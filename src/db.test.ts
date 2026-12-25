import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { walletBalances } from "./core/wallets";
import type { AppData, Expense } from "./core/types";
import {
  db,
  addExpense,
  addIncome,
  addReserve,
  addTransfer,
  addUtang,
  correctWallet,
  deleteExpense,
  deleteIncome,
  deleteTransfer,
  getSnapshot,
  payUtang,
  removePayment,
  removeReserve,
  removeUtang,
  replaceAll,
  setBillDue,
  setNickname,
  setPlan,
  updateExpense,
  updateIncome,
  writeOffUtang,
} from "./db";

const empty: AppData = { plan: null, incomes: [], expenses: [], transfers: [] };
const fields = {
  date: "2026-01-05",
  amount: 100,
  category: "Food" as const,
  note: "",
  wallet: "Cash" as const,
};
const money = {
  date: "2026-01-05",
  amount: 50000,
  note: "1st give",
  wallet: "GCash" as const,
};
const other: Expense = { id: "new", ...fields, createdAt: 1 };

beforeEach(async () => {
  await db.settings.clear(); // an import keeps the nickname, so it needs clearing by hand
  await replaceAll(empty);
});

it("starts empty", async () => expect(await getSnapshot()).toEqual(empty));

it("adds, edits and deletes an expense", async () => {
  const id = await addExpense(fields);
  await updateExpense(id, { ...fields, amount: 250 });
  expect((await getSnapshot()).expenses).toMatchObject([{ id, amount: 250 }]);
  await deleteExpense(id);
  expect((await getSnapshot()).expenses).toEqual([]);
});
it("adds, edits and deletes money received", async () => {
  const id = await addIncome(money);
  await updateIncome(id, { ...money, amount: 70000 });
  expect((await getSnapshot()).incomes).toMatchObject([{ id, amount: 70000 }]);
  await deleteIncome(id);
  expect((await getSnapshot()).incomes).toEqual([]);
});
it("adding money never sets or changes the last day", async () => {
  await addIncome(money);
  expect((await getSnapshot()).plan).toBeNull();
  await setPlan({ until: "2026-01-14" });
  await addIncome(money);
  expect(await getSnapshot()).toMatchObject({
    plan: { until: "2026-01-14" },
    incomes: [{ amount: 50000 }, { amount: 50000 }],
  });
});
it("says so when the record being edited is gone", async () => {
  await expect(updateExpense("missing", fields)).rejects.toThrow();
  await expect(updateIncome("missing", money)).rejects.toThrow();
});
it("changes one part of the plan without touching the rest", async () => {
  await setPlan({ savings: 500 });
  await addReserve("setAside", { name: "Rent", amount: 200 });
  await setPlan({ until: "2026-01-14" });
  expect((await getSnapshot()).plan).toMatchObject({
    savings: 500,
    until: "2026-01-14",
    setAside: [{ name: "Rent", amount: 200 }],
  });
});
it("paying a bill logs the expense and removes the bill together", async () => {
  await addReserve("setAside", { name: "Rent", amount: 200 });
  const id = (await getSnapshot()).plan!.setAside[0]!.id;
  await addExpense(fields, id);
  expect(await getSnapshot()).toMatchObject({
    plan: { setAside: [] },
    expenses: [{ amount: 100 }],
  });
  await expect(addExpense(fields, id)).rejects.toThrow();
  expect((await getSnapshot()).expenses).toHaveLength(1);
});
it("sets, changes and removes the day a bill is due", async () => {
  await addReserve("setAside", { name: "Rent", amount: 200 });
  await addReserve("setAside", { name: "Load", amount: 50, due: "2026-01-09" });
  const bills = async () => (await getSnapshot()).plan!.setAside;
  const [rent, load] = await bills();
  await setBillDue(rent!.id, "2026-01-08");
  await setBillDue(rent!.id, "2026-01-10");
  expect(await bills()).toEqual([{ ...rent, due: "2026-01-10" }, load]);
  await setBillDue(rent!.id, null);
  expect(await bills()).toEqual([rent, load]);
  expect("due" in (await bills())[0]!).toBe(false);
  await expect(setBillDue("missing", "2026-01-08")).rejects.toThrow();
});
it("money that arrives stops being waited for", async () => {
  await setPlan({ until: "2026-01-14" });
  await addReserve("waiting", { name: "2nd give", amount: 50000 });
  const id = (await getSnapshot()).plan!.waiting[0]!.id;
  await addIncome(money, id);
  expect(await getSnapshot()).toMatchObject({
    plan: { waiting: [], until: "2026-01-14" },
    incomes: [{ amount: 50000 }],
  });
});
it("removes a reserve", async () => {
  await addReserve("waiting", { name: "x", amount: 1 });
  await removeReserve("waiting", (await getSnapshot()).plan!.waiting[0]!.id);
  expect((await getSnapshot()).plan!.waiting).toEqual([]);
});
it("saves a nickname without making a plan, and lets it change", async () => {
  await setNickname("Kai");
  expect(await getSnapshot()).toEqual({ ...empty, nickname: "Kai" });
  await setPlan({ savings: 500 });
  await setNickname("Yan");
  expect(await getSnapshot()).toMatchObject({
    nickname: "Yan",
    plan: { savings: 500 },
  });
});
it("an import brings its nickname, or keeps the one here when it has none", async () => {
  await setNickname("Kai");
  await replaceAll(empty);
  expect((await getSnapshot()).nickname).toBe("Kai");
  await replaceAll({ ...empty, nickname: "Yan" });
  expect((await getSnapshot()).nickname).toBe("Yan");
});
it("replaces everything on import", async () => {
  await addExpense(fields);
  await addIncome(money);
  await replaceAll({ ...empty, expenses: [other] });
  expect(await getSnapshot()).toEqual({ ...empty, expenses: [other] });
});
it("keeps the old data when an import fails part-way", async () => {
  await addIncome(money);
  await addExpense(fields);
  const before = await getSnapshot();
  await expect(
    replaceAll({ ...empty, expenses: [other, { ...other }] }),
  ).rejects.toThrow();
  expect(await getSnapshot()).toEqual(before);
});
it("correcting a wallet records the difference as money or spending", async () => {
  const balance = async () =>
    walletBalances(await getSnapshot(), "2026-01-10").Maya;
  await correctWallet("Maya", 30000, "2026-01-10");
  expect(await balance()).toBe(30000);
  await correctWallet("Maya", 12000, "2026-01-10");
  expect(await balance()).toBe(12000);
  await correctWallet("Maya", 12000, "2026-01-10");
  expect(await getSnapshot()).toMatchObject({
    incomes: [{ amount: 30000, wallet: "Maya" }],
    expenses: [{ amount: 18000, wallet: "Maya", category: "Other" }],
  });
});
it("moves money between wallets, and can take it back", async () => {
  await addTransfer({
    date: "2026-01-10",
    amount: 500,
    from: "GCash",
    to: "Cash",
  });
  const { transfers } = await getSnapshot();
  expect(transfers).toMatchObject([{ amount: 500, from: "GCash", to: "Cash" }]);
  await deleteTransfer(transfers[0]!.id);
  expect((await getSnapshot()).transfers).toEqual([]);
});

const lent = {
  kind: "lent" as const,
  name: "Ben",
  amount: 20000,
  date: "2026-01-05",
  wallet: "Cash" as const,
};
const part = { date: "2026-01-06", amount: 5000, wallet: "GCash" as const };
const utang = async () => (await getSnapshot()).plan?.utang ?? [];
it("adds utang, takes part payments, and can undo either", async () => {
  await addUtang(lent);
  const { id } = (await utang())[0]!;
  await payUtang(id, part);
  expect(await utang()).toMatchObject([{ ...lent, payments: [part] }]);
  await removePayment(id, (await utang())[0]!.payments[0]!.id);
  expect((await utang())[0]!.payments).toEqual([]);
  await removeUtang(id);
  expect(await utang()).toEqual([]);
  await expect(removeUtang(id)).rejects.toThrow();
});
it("never takes more than is still owed, even from two quick taps", async () => {
  await addUtang(lent);
  const { id } = (await utang())[0]!;
  const all = { ...part, amount: 20000 };
  const results = await Promise.allSettled([
    payUtang(id, all),
    payUtang(id, all),
  ]);
  expect(results.map((r) => r.status)).toEqual(["fulfilled", "rejected"]);
  expect((await utang())[0]!.payments).toHaveLength(1);
});
it("writes off the rest of an utang as spending, keeping what was paid", async () => {
  await addUtang(lent);
  const { id } = (await utang())[0]!;
  await payUtang(id, part);
  await writeOffUtang(id);
  expect(await getSnapshot()).toMatchObject({
    plan: { utang: [{ amount: 5000, payments: [{ amount: 5000 }] }] },
    expenses: [{ amount: 15000, date: "2026-01-05", note: "Utang: Ben" }],
    incomes: [],
  });
});
it("forgiven utang becomes ordinary money", async () => {
  await addUtang({ ...lent, kind: "borrowed" });
  await writeOffUtang((await utang())[0]!.id);
  expect(await getSnapshot()).toMatchObject({
    plan: { utang: [] },
    incomes: [{ amount: 20000, note: "From Ben" }],
  });
});
it("correcting a wallet allows for utang", async () => {
  await addUtang({ ...lent, kind: "borrowed" });
  await correctWallet("Cash", 15000, "2026-01-05");
  expect((await getSnapshot()).expenses).toMatchObject([{ amount: 5000 }]);
});
