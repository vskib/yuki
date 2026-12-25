import { daysBetween, isValidDate } from "./dates";
import { parseMoney } from "./money";
import {
  isCategory,
  isWallet,
  type ExpenseFields,
  type IncomeFields,
  type ReserveFields,
} from "./types";

export const MAX_NOTE = 200;
export const MAX_NAME = 60;
export const MAX_NICKNAME = 20;
export const MAX_RESERVES = 50;
export const MAX_GOALS = 20;
const MAX_DAYS_AHEAD = 731;

export type Errors = Record<string, string>;
export type Result<T> = { ok: true; value: T } | { ok: false; errors: Errors };

export interface IncomeDraft {
  date: string;
  amount: string;
  note: string;
  wallet: string;
}

export interface ExpenseDraft extends IncomeDraft {
  category: string;
}

const finish = <T>(errors: Errors, value: T): Result<T> =>
  Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };

/** Reads a money field, recording an error under `field`. */
function money(text: string, field: string, errors: Errors): number {
  const result = parseMoney(text);
  if (!result.ok) errors[field] = result.error;
  else if (result.value === 0) errors[field] = "Enter an amount above zero.";
  else return result.value;
  return 0;
}

function entry(draft: IncomeDraft, errors: Errors): IncomeFields {
  const note = draft.note.trim();
  if (!isValidDate(draft.date)) errors.date = "Choose a valid date.";
  if (note.length > MAX_NOTE)
    errors.note = `Keep the note under ${MAX_NOTE} characters.`;
  const wallet = isWallet(draft.wallet) ? draft.wallet : "Cash";
  if (wallet !== draft.wallet) errors.wallet = "Choose a wallet.";
  return {
    date: draft.date,
    amount: money(draft.amount, "amount", errors),
    note,
    wallet,
  };
}

export function validateExpense(draft: ExpenseDraft): Result<ExpenseFields> {
  const errors: Errors = {};
  const fields = entry(draft, errors);
  const { category } = draft;
  if (!isCategory(category))
    return { ok: false, errors: { ...errors, category: "Choose a category." } };
  return finish(errors, { ...fields, category });
}

export function validateIncome(
  draft: IncomeDraft,
  today: string,
): Result<IncomeFields> {
  const errors: Errors = {};
  const fields = entry(draft, errors);
  if (!errors.date && draft.date > today)
    errors.date =
      'Use the day it arrived. For later money, use "Still waiting for".';
  return finish(errors, fields);
}

export function validateReserve(draft: {
  name: string;
  amount: string;
  /** Empty when there is none. It can be in the past, because a bill may already be late. */
  due?: string;
}): Result<ReserveFields> {
  const errors: Errors = {};
  const name = draft.name.trim();
  if (!name) errors.name = "Enter a name.";
  else if (name.length > MAX_NAME)
    errors.name = `Keep the name under ${MAX_NAME} characters.`;
  const amount = money(draft.amount, "amount", errors);
  const { due } = draft;
  if (due && !isValidDate(due)) errors.due = "Choose a valid date.";
  return finish(errors, { name, amount, ...(due && { due }) });
}

/** Counts whole characters, so an emoji is one and not two. */
export function validateNickname(text: string): Result<string> {
  const nickname = text.trim().replace(/\s+/g, " ");
  // Characters that show nothing, such as a zero-width space, are not a name on their own.
  if (!/[^\p{C}\p{Z}]/u.test(nickname))
    return { ok: false, errors: { nickname: "Enter a nickname." } };
  if ([...nickname].length > MAX_NICKNAME)
    return {
      ok: false,
      errors: { nickname: `Keep it to ${MAX_NICKNAME} characters or fewer.` },
    };
  return { ok: true, value: nickname };
}

export function validateSavings(text: string): Result<number> {
  if (text.trim() === "") return { ok: true, value: 0 };
  const result = parseMoney(text);
  return result.ok ? result : { ok: false, errors: { savings: result.error } };
}

export function validateUntil(until: string, today: string): Result<string> {
  const fail = (message: string): Result<string> => ({
    ok: false,
    errors: { until: message },
  });
  if (!isValidDate(until)) return fail("Choose a valid day.");
  if (until < today) return fail("Choose today or a later day.");
  if (daysBetween(today, until) >= MAX_DAYS_AHEAD)
    return fail("Choose a day within 2 years.");
  return { ok: true, value: until };
}
