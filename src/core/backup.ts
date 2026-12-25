import { isValidDate } from "./dates";
import {
  MAX_GOALS,
  MAX_NAME,
  MAX_NOTE,
  MAX_RESERVES,
  validateNickname,
} from "./forms";
import { isMoney } from "./money";
import {
  isCategory,
  isWallet,
  type AppData,
  type Expense,
  type Goal,
  type Income,
  type Plan,
  type Reserve,
  type Transfer,
  type Utang,
  type UtangPayment,
} from "./types";
import { MAX_PAYMENTS, MAX_UTANG, owedOn } from "./utang";

const APP = "self-daily-budget-planner";
const VERSION = 4;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_RECORDS = 50_000;

export type BackupResult =
  { ok: true; data: AppData } | { ok: false; errors: string[] };

export const createBackup = (
  { nickname, plan, incomes, expenses, transfers }: AppData,
  now: Date,
): string =>
  JSON.stringify(
    {
      app: APP,
      version: VERSION,
      exportedAt: now.toISOString(),
      nickname,
      plan,
      incomes,
      expenses,
      transfers,
    },
    null,
    2,
  );

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= 100;

type Entry = Pick<Income, "id" | "date" | "amount" | "createdAt">;

function readEntry(raw: unknown): Entry | string {
  if (!isObject(raw)) return "is not a record";
  const { id, date, amount, createdAt } = raw;
  if (!isId(id)) return "has no valid id";
  if (!isValidDate(date)) return "has an invalid date";
  if (!isMoney(amount, 1)) return "has an invalid amount";
  if (
    typeof createdAt !== "number" ||
    !Number.isSafeInteger(createdAt) ||
    createdAt < 0
  )
    return "has an invalid creation time";
  return { id, date, amount, createdAt };
}

function readIncome(raw: unknown): Income | string {
  const entry = readEntry(raw);
  if (typeof entry === "string") return entry;
  const { note, wallet } = raw as Raw;
  if (typeof note !== "string" || note.length > MAX_NOTE)
    return "has an invalid note";
  if (!isWallet(wallet)) return "has an unknown wallet";
  return { ...entry, note, wallet };
}

function readTransfer(raw: unknown): Transfer | string {
  const entry = readEntry(raw);
  if (typeof entry === "string") return entry;
  const { from, to, feeId } = raw as Raw;
  if (!isWallet(from) || !isWallet(to) || from === to)
    return "has invalid wallets";
  if (feeId !== undefined && !isId(feeId)) return "has an invalid fee";
  return { ...entry, from, to, ...(feeId !== undefined && { feeId }) };
}

function readExpense(raw: unknown): Expense | string {
  const entry = readIncome(raw);
  if (typeof entry === "string") return entry;
  const { category } = raw as Raw;
  return isCategory(category)
    ? { ...entry, category }
    : "has an unknown category";
}

/** Reads every record in a list, noting each bad or repeated one. */
function readRecords<T extends { id: string }>(
  raw: unknown,
  label: string,
  read: (item: unknown) => T | string,
  errors: string[],
): T[] {
  if (!Array.isArray(raw)) {
    errors.push(`The ${label.toLowerCase()} list is missing.`);
    return [];
  }
  if (raw.length > MAX_RECORDS) {
    errors.push(`The ${label.toLowerCase()} list is too long.`);
    return [];
  }
  const ids = new Set<string>();
  const records: T[] = [];
  raw.forEach((item: unknown, i) => {
    const record = read(item);
    if (typeof record === "string") errors.push(`${label} ${i + 1} ${record}.`);
    else if (ids.has(record.id))
      errors.push(`${label} ${i + 1} repeats an earlier id.`);
    else {
      ids.add(record.id);
      records.push(record);
    }
  });
  return records;
}

/** Only bills have a due day, and not all of them do. */
function readReserves(raw: unknown, bills = false): Reserve[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_RESERVES) return null;
  const reserves: Reserve[] = [];
  for (const item of raw) {
    if (!isObject(item)) return null;
    const { id, name, amount } = item;
    if (
      !isId(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > MAX_NAME ||
      !isMoney(amount, 1)
    )
      return null;
    if (reserves.some((r) => r.id === id)) return null;
    const due = bills ? item.due : undefined;
    if (due !== undefined && !isValidDate(due)) return null;
    reserves.push({ id, name, amount, ...(due !== undefined && { due }) });
  }
  return reserves;
}

function readGoals(raw: unknown): Goal[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_GOALS) return null;
  const goals: Goal[] = [];
  for (const item of raw) {
    if (!isObject(item)) return null;
    const { id, name, target, saved } = item;
    if (
      !isId(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > MAX_NAME ||
      !isMoney(target, 1) ||
      !isMoney(saved)
    )
      return null;
    if (goals.some((g) => g.id === id)) return null;
    goals.push({ id, name, target, saved });
  }
  return goals;
}

function readPayments(raw: unknown): UtangPayment[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_PAYMENTS) return null;
  const payments: UtangPayment[] = [];
  for (const item of raw) {
    const entry = readEntry(item);
    if (typeof entry === "string") return null;
    const { wallet } = item as Raw;
    if (!isWallet(wallet) || payments.some((p) => p.id === entry.id))
      return null;
    payments.push({ ...entry, wallet });
  }
  return payments;
}

function readUtang(raw: unknown): Utang[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_UTANG) return null;
  const list: Utang[] = [];
  for (const item of raw) {
    const entry = readEntry(item);
    if (typeof entry === "string") return null;
    const { kind, name, wallet } = item as Raw;
    const payments = readPayments((item as Raw).payments);
    if (
      (kind !== "borrowed" && kind !== "lent") ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > MAX_NAME ||
      (wallet !== null && !isWallet(wallet)) ||
      !payments ||
      list.some((u) => u.id === entry.id)
    )
      return null;
    const utang: Utang = { ...entry, kind, name, wallet, payments };
    if (owedOn(utang) < 0) return null;
    list.push(utang);
  }
  return list;
}

function readPlan(raw: unknown, errors: string[]): Plan | null {
  if (raw === null) return null;
  const fail = (message: string) => {
    errors.push(`The plan ${message}.`);
    return null;
  };
  if (!isObject(raw)) return fail("is missing or damaged");
  const { until, savings } = raw;
  const setAside = readReserves(raw.setAside, true);
  const waiting = readReserves(raw.waiting);
  if (until !== null && !isValidDate(until))
    return fail("has an invalid last day");
  if (!isMoney(savings)) return fail("has invalid savings");
  if (!setAside) return fail("has an invalid bill");
  if (!waiting) return fail("has an invalid entry for money still to come");
  // Backups made before goals or utang existed have none.
  const goals = raw.goals === undefined ? undefined : readGoals(raw.goals);
  if (goals === null) return fail("has an invalid savings goal");
  const utang = raw.utang === undefined ? undefined : readUtang(raw.utang);
  if (utang === null) return fail("has an invalid utang");
  return {
    until,
    setAside,
    savings,
    waiting,
    ...(goals && { goals }),
    ...(utang && { utang }),
  };
}

/** Version 2 had one fixed allowance. Its bills and savings still make sense; the schedule does not. */
export const planFromVersion2 = (raw: unknown): unknown =>
  isObject(raw)
    ? {
        until: null,
        setAside: raw.fixedCosts,
        savings: raw.savingsGoal,
        waiting: [],
      }
    : raw;

/** Checks the whole file. Returns clean data only when every record is valid. */
export function parseBackup(text: string): BackupResult {
  const reject = (...errors: string[]): BackupResult => ({ ok: false, errors });
  if (text.length > MAX_BACKUP_BYTES)
    return reject("This file is too large to be a backup from this app.");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return reject("This file is not readable as a backup.");
  }
  if (!isObject(raw) || raw.app !== APP)
    return reject("This file is not a backup from this app.");
  if (raw.version !== VERSION && raw.version !== 3 && raw.version !== 2)
    return reject("This backup was made by a different version of the app.");

  const beforeMoney = raw.version === 2;
  const beforeWallets = raw.version !== VERSION;
  /** Records from before wallets existed count as cash. */
  const placed = (item: unknown) =>
    beforeWallets && isObject(item) ? { ...item, wallet: "Cash" } : item;
  const errors: string[] = [];
  const plan = readPlan(
    beforeMoney ? planFromVersion2(raw.plan) : raw.plan,
    errors,
  );
  const incomes = beforeMoney
    ? []
    : readRecords(
        raw.incomes,
        "Money",
        (item) => readIncome(placed(item)),
        errors,
      );
  const expenses = readRecords(
    raw.expenses,
    "Expense",
    (item) => readExpense(placed(item)),
    errors,
  );
  const transfers = beforeWallets
    ? []
    : readRecords(raw.transfers, "Transfer", readTransfer, errors);
  // Backups made before nicknames existed have none.
  const name =
    raw.nickname === undefined
      ? null
      : validateNickname(typeof raw.nickname === "string" ? raw.nickname : "");
  if (name && !name.ok) errors.push("The nickname is not valid.");
  return errors.length
    ? { ok: false, errors }
    : {
        ok: true,
        data: {
          ...(name?.ok && { nickname: name.value }),
          plan,
          incomes,
          expenses,
          transfers,
        },
      };
}
