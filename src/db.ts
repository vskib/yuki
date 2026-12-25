import Dexie, { type EntityTable } from "dexie";
import { planFromVersion2 } from "./core/backup";
import {
  EMPTY_PLAN,
  type AppData,
  type Expense,
  type ExpenseFields,
  type Income,
  type IncomeFields,
  type PaymentFields,
  type Plan,
  type ReserveFields,
  type Transfer,
  type TransferFields,
  type Utang,
  type UtangFields,
  type Wallet,
} from "./core/types";
import { MAX_PAYMENTS, MAX_UTANG, owedOn, writeOff } from "./core/utang";
import { walletCorrection } from "./core/wallets";

// Every site under username.github.io shares one storage area, so the name must be distinctive.
export const db = new Dexie("self-daily-budget-planner") as Dexie & {
  expenses: EntityTable<Expense, "id">;
  incomes: EntityTable<Income, "id">;
  transfers: EntityTable<Transfer, "id">;
  /** Two records: 'plan' and 'nickname'. */
  settings: EntityTable<{ key: string; plan?: Plan; nickname?: string }, "key">;
};
db.version(1).stores({ expenses: "id, date", settings: "key" });
// Version 1 plans covered a whole semester, so their amounts mean something else now. Expenses stay.
db.version(2).upgrade((tx) => tx.table("settings").clear());
// Version 2 had one fixed allowance. Its bills and savings carry over.
db.version(3)
  .stores({ incomes: "id, date" })
  .upgrade((tx) =>
    tx
      .table("settings")
      .toCollection()
      .modify((record: { plan: unknown }) => {
        record.plan = planFromVersion2(record.plan);
      }),
  );

// Everything recorded before wallets existed counts as cash.
db.version(4)
  .stores({ transfers: "id, date" })
  .upgrade(async (tx) => {
    await tx.table("expenses").toCollection().modify({ wallet: "Cash" });
    await tx.table("incomes").toCollection().modify({ wallet: "Cash" });
  });

export type ReserveList = "setAside" | "waiting";

const stamp = () => ({ id: crypto.randomUUID(), createdAt: Date.now() });

/** Changes the plan inside one transaction, so two quick edits cannot overwrite each other. */
const editPlan = (edit: (plan: Plan) => Partial<Plan>): Promise<void> =>
  db.transaction("rw", db.settings, async () => {
    const plan = (await db.settings.get("plan"))?.plan ?? EMPTY_PLAN;
    await db.settings.put({ key: "plan", plan: { ...plan, ...edit(plan) } });
  });

export const setPlan = (
  change: Partial<Pick<Plan, "until" | "savings">>,
): Promise<void> => editPlan(() => change);

/** Kept apart from the plan, because having a plan means the app has been used. */
export const setNickname = async (nickname: string): Promise<void> => {
  await db.settings.put({ key: "nickname", nickname });
};

export const addReserve = (
  list: ReserveList,
  fields: ReserveFields,
): Promise<void> =>
  editPlan((plan) => ({
    [list]: [...plan[list], { ...fields, id: crypto.randomUUID() }],
  }));

export const removeReserve = (list: ReserveList, id: string): Promise<void> =>
  editPlan((plan) => {
    if (!plan[list].some((r) => r.id === id))
      throw new Error("This entry no longer exists.");
    return { [list]: plan[list].filter((r) => r.id !== id) };
  });

/** Changes the day a bill is due, or takes it off when `due` is null. */
export const setBillDue = (id: string, due: string | null): Promise<void> =>
  editPlan(({ setAside }) => {
    if (!setAside.some((b) => b.id === id))
      throw new Error("This bill no longer exists.");
    return {
      setAside: setAside.map(({ due: before, ...bill }) => {
        const day = bill.id === id ? due : before;
        return day ? { ...bill, due: day } : bill;
      }),
    };
  });

export const addGoal = (name: string, target: number): Promise<void> =>
  editPlan(({ goals = [] }) => ({
    goals: [...goals, { id: crypto.randomUUID(), name, target, saved: 0 }],
  }));

/** Puts money in a goal, or takes it back when `change` is negative. */
export const changeGoal = (id: string, change: number): Promise<void> =>
  editPlan(({ goals = [] }) => {
    const goal = goals.find((g) => g.id === id);
    if (!goal || goal.saved + change < 0)
      throw new Error("This goal no longer has that much.");
    return {
      goals: goals.map((g) =>
        g.id === id ? { ...g, saved: g.saved + change } : g,
      ),
    };
  });

export const removeGoal = (id: string): Promise<void> =>
  editPlan(({ goals = [] }) => ({ goals: goals.filter((g) => g.id !== id) }));

export const addUtang = (fields: UtangFields): Promise<void> =>
  editPlan(({ utang = [] }) => {
    if (utang.length >= MAX_UTANG) throw new Error("There is too much utang.");
    return { utang: [...utang, { ...fields, ...stamp(), payments: [] }] };
  });

/** Replaces one utang with what `edit` returns, or removes it when that is null. */
const editUtang = (id: string, edit: (utang: Utang) => Utang | null) =>
  editPlan(({ utang = [] }) => {
    if (!utang.some((u) => u.id === id))
      throw new Error("This utang no longer exists.");
    return {
      utang: utang.flatMap((u) => (u.id === id ? (edit(u) ?? []) : u)),
    };
  });

export const payUtang = (id: string, fields: PaymentFields): Promise<void> =>
  editUtang(id, (u) => {
    if (fields.amount > owedOn(u) || u.payments.length >= MAX_PAYMENTS)
      throw new Error("That is more than is still owed.");
    return { ...u, payments: [...u.payments, { ...fields, ...stamp() }] };
  });

export const removePayment = (id: string, paymentId: string): Promise<void> =>
  editUtang(id, (u) => ({
    ...u,
    payments: u.payments.filter((p) => p.id !== paymentId),
  }));

/** For one added by mistake. Everything it moved between wallets is undone too. */
export const removeUtang = (id: string): Promise<void> =>
  editUtang(id, () => null);

/** Closes an utang whose rest will never be paid, recording that rest as spending or as money. */
export const writeOffUtang = (id: string): Promise<void> =>
  db.transaction("rw", db.expenses, db.incomes, db.settings, async () => {
    let closed: ReturnType<typeof writeOff> | undefined;
    await editUtang(id, (u) => (closed = writeOff(u)).left);
    if (closed?.expense)
      await db.expenses.add({ ...closed.expense, id: crypto.randomUUID() });
    if (closed?.income)
      await db.incomes.add({ ...closed.income, id: crypto.randomUUID() });
  });

/** With `heldId`, also takes that bill or goal off the plan, so it is never counted twice. */
export const addExpense = (
  fields: ExpenseFields,
  heldId?: string,
): Promise<string> =>
  db.transaction("rw", db.expenses, db.settings, async () => {
    const expense = { ...fields, ...stamp() };
    await db.expenses.add(expense);
    if (heldId) {
      const goals = (await db.settings.get("plan"))?.plan?.goals ?? [];
      await (goals.some((g) => g.id === heldId)
        ? removeGoal(heldId)
        : removeReserve("setAside", heldId));
    }
    return expense.id;
  });

/** Logs several expenses together. Either all of them are saved or none are. */
export const addExpenses = (list: ExpenseFields[]): Promise<Expense[]> =>
  db.transaction("rw", db.expenses, async () => {
    const added = list.map((fields) => ({ ...fields, ...stamp() }));
    await db.expenses.bulkAdd(added);
    return added;
  });

/** Records money that arrived. With `waitingId`, it is also no longer being waited for. */
export const addIncome = (
  fields: IncomeFields,
  waitingId?: string,
): Promise<string> =>
  db.transaction("rw", db.incomes, db.settings, async () => {
    const income = { ...fields, ...stamp() };
    await db.incomes.add(income);
    if (waitingId) await removeReserve("waiting", waitingId);
    return income.id;
  });

export const updateExpense = (
  id: string,
  fields: ExpenseFields,
): Promise<void> =>
  db.transaction("rw", db.expenses, async () => {
    const existing = await db.expenses.get(id);
    if (!existing) throw new Error("This expense no longer exists.");
    await db.expenses.put({ ...existing, ...fields });
  });

export const updateIncome = (id: string, fields: IncomeFields): Promise<void> =>
  db.transaction("rw", db.incomes, async () => {
    const existing = await db.incomes.get(id);
    if (!existing) throw new Error("This record no longer exists.");
    await db.incomes.put({ ...existing, ...fields });
  });

/** Makes a wallet match what it really holds, recording the difference as money or as spending. */
export const correctWallet = (
  wallet: Wallet,
  actual: number,
  today: string,
): Promise<void> =>
  db.transaction(
    "rw",
    db.expenses,
    db.incomes,
    db.transfers,
    db.settings,
    async () => {
      const amount = walletCorrection(
        await getSnapshot(),
        wallet,
        actual,
        today,
      );
      const record = {
        date: today,
        amount: Math.abs(amount),
        note: `${wallet} balance update`,
        wallet,
        ...stamp(),
      };
      if (amount > 0) await db.incomes.add(record);
      if (amount < 0) await db.expenses.add({ ...record, category: "Other" });
    },
  );

/** Moves money between wallets. A fee is real spending, so it becomes an expense. */
export const addTransfer = (fields: TransferFields, fee = 0): Promise<void> =>
  db.transaction("rw", db.transfers, db.expenses, async () => {
    const { date, from, to } = fields;
    const feeExpense: Expense | null =
      fee > 0
        ? {
            ...stamp(),
            date,
            amount: fee,
            category: "Other",
            note: `Fee, ${from} to ${to}`,
            wallet: from,
          }
        : null;
    if (feeExpense) await db.expenses.add(feeExpense);
    await db.transfers.add({
      ...fields,
      ...stamp(),
      ...(feeExpense && { feeId: feeExpense.id }),
    });
  });

/** Undoes a move, along with the fee it recorded. */
export const deleteTransfer = (id: string): Promise<void> =>
  db.transaction("rw", db.transfers, db.expenses, async () => {
    const feeId = (await db.transfers.get(id))?.feeId;
    if (feeId) await db.expenses.delete(feeId);
    await db.transfers.delete(id);
  });
export const deleteExpense = (id: string): Promise<void> =>
  db.expenses.delete(id);
export const deleteIncome = (id: string): Promise<void> =>
  db.incomes.delete(id);

const newestFirst = (a: Transfer | Income, b: Transfer | Income) =>
  b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

/** Newest day first, and newest entry first within a day. */
export const getSnapshot = (): Promise<AppData> =>
  db.transaction(
    "r",
    db.expenses,
    db.incomes,
    db.transfers,
    db.settings,
    async () => {
      const [expenses, incomes, transfers, record, name] = await Promise.all([
        db.expenses.toArray(),
        db.incomes.toArray(),
        db.transfers.toArray(),
        db.settings.get("plan"),
        db.settings.get("nickname"),
      ]);
      return {
        ...(name?.nickname && { nickname: name.nickname }),
        plan: record?.plan ?? null,
        incomes: incomes.sort(newestFirst),
        expenses: expenses.sort(newestFirst),
        transfers: transfers.sort(newestFirst),
      };
    },
  );

/** Replaces everything in one transaction. If any write fails, the old data stays.
 *  The nickname is kept when the new data has none, as in older backups. */
export const replaceAll = ({
  nickname,
  plan,
  incomes,
  expenses,
  transfers,
}: AppData): Promise<void> =>
  db.transaction(
    "rw",
    db.expenses,
    db.incomes,
    db.transfers,
    db.settings,
    async () => {
      const name = nickname ?? (await db.settings.get("nickname"))?.nickname;
      await Promise.all([
        db.expenses.clear(),
        db.incomes.clear(),
        db.transfers.clear(),
        db.settings.clear(),
      ]);
      await db.incomes.bulkAdd(incomes);
      await db.transfers.bulkAdd(transfers);
      await db.expenses.bulkAdd(expenses);
      if (plan) await db.settings.put({ key: "plan", plan });
      if (name) await setNickname(name);
    },
  );
