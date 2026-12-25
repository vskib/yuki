import "fake-indexeddb/auto";
import Dexie from "dexie";
import { expect, it } from "vitest";

it("keeps expenses, bills and savings when upgrading from the fixed-allowance version", async () => {
  const old = new Dexie("self-daily-budget-planner");
  old.version(2).stores({ expenses: "id, date", settings: "key" });
  const expense = {
    id: "e",
    date: "2026-01-05",
    amount: 100,
    category: "Food",
    note: "",
    createdAt: 1,
  };
  const bill = { id: "f", name: "Rent", amount: 200 };
  await old.table("expenses").add(expense);
  await old.table("settings").put({
    key: "plan",
    plan: {
      startDate: "2026-01-05",
      allowance: 1,
      frequency: "daily",
      fixedCosts: [bill],
      savingsGoal: 5,
    },
  });
  old.close();
  const { getSnapshot } = await import("./db");
  expect(await getSnapshot()).toEqual({
    plan: { until: null, setAside: [bill], savings: 5, waiting: [] },
    incomes: [],
    expenses: [{ ...expense, wallet: "Cash" }],
    transfers: [],
  });
});
