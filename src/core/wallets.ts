import { firstDay } from "./budget";
import { parseMoney } from "./money";
import {
  WALLETS,
  isWallet,
  type AppData,
  type Expense,
  type Transfer,
  type Wallet,
} from "./types";
import { utangMoves } from "./utang";
import type { Errors, Result } from "./forms";

export type Balances = Record<Wallet, number>;

/** What each wallet holds today. Counts the same money and spending as the budget does. */
export function walletBalances(
  data: AppData,
  today: string,
  first = firstDay(data),
): Balances {
  const balances = Object.fromEntries(WALLETS.map((w) => [w, 0])) as Balances;
  for (const i of data.incomes)
    if (i.date <= today) balances[i.wallet] += i.amount;
  for (const e of data.expenses)
    if (first !== null && e.date >= first && e.date <= today)
      balances[e.wallet] -= e.amount;
  for (const t of data.transfers) {
    if (t.date > today) continue;
    balances[t.from] -= t.amount;
    balances[t.to] += t.amount;
  }
  for (const m of utangMoves(data.plan, first, today))
    balances[m.wallet] += m.amount;
  return balances;
}

/** How much to record so the wallet holds `actual`: positive is money, negative is spending. */
export function walletCorrection(
  data: AppData,
  wallet: Wallet,
  actual: number,
  today: string,
): number {
  // Recording the very first money today also makes today's spending count.
  const first = firstDay(data) ?? today;
  return (
    actual - walletBalances(data, today, first < today ? first : today)[wallet]
  );
}

/** The wallet used most recently, to preselect it. */
export const lastWallet = (expenses: readonly Expense[]): Wallet =>
  expenses.reduce<Expense | null>(
    (last, e) => (!last || e.createdAt > last.createdAt ? e : last),
    null,
  )?.wallet ?? "Cash";

export function validateTransfer(
  draft: { amount: string; from: string; to: string; fee?: string },
  balances: Balances,
): Result<Pick<Transfer, "amount" | "from" | "to"> & { fee?: number }> {
  const errors: Errors = {};
  const { from, to } = draft;
  const amount = parseMoney(draft.amount);
  if (!amount.ok) errors.amount = amount.error;
  else if (amount.value === 0) errors.amount = "Enter an amount above zero.";
  const typedFee = draft.fee?.trim()
    ? parseMoney(draft.fee)
    : ({ ok: true, value: 0 } as const);
  const fee = typedFee.ok ? typedFee.value : 0;
  if (!typedFee.ok) errors.fee = typedFee.error;
  if (!isWallet(from) || !isWallet(to))
    return { ok: false, errors: { ...errors, wallet: "Choose both wallets." } };
  if (from === to) errors.wallet = "Choose two different wallets.";
  if (amount.ok && !errors.amount && amount.value + fee > balances[from])
    errors.amount = `${from} doesn't have that much${fee ? " with the fee" : ""}. Update its balance first.`;
  return amount.ok && Object.keys(errors).length === 0
    ? {
        ok: true,
        value: { amount: amount.value, from, to, ...(fee > 0 && { fee }) },
      }
    : { ok: false, errors };
}
