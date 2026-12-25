import { formatMoney } from "./money";
import { isValidDate } from "./dates";
import { validateReserve, type Errors, type Result } from "./forms";
import {
  isWallet,
  type AppData,
  type Expense,
  type Income,
  type PaymentFields,
  type Plan,
  type Utang,
  type UtangFields,
  type Wallet,
} from "./types";

/** Far more than anyone needs. Settled ones are kept, so this counts them too. */
export const MAX_UTANG = 1000;
export const MAX_PAYMENTS = 1000;

type MaybePlan = Pick<Plan, "utang"> | null;

/** What is still to be paid. */
export const owedOn = ({ amount, payments }: Utang): number =>
  payments.reduce((left, p) => left - p.amount, amount);

export interface UtangMove {
  date: string;
  /** Positive came in, negative went out. */
  amount: number;
  wallet: Wallet;
}

/** Every time utang moved money. Like spending, money going out only counts from `first`, the first money, on. */
export function utangMoves(
  plan: MaybePlan,
  first: string | null = null,
  today?: string,
): UtangMove[] {
  return (plan?.utang ?? [])
    .flatMap(({ kind, date, amount, wallet, payments }) => {
      const sign = kind === "borrowed" ? 1 : -1;
      return [
        ...(wallet ? [{ date, amount: sign * amount, wallet }] : []),
        ...payments.map((p) => ({
          date: p.date,
          amount: -sign * p.amount,
          wallet: p.wallet,
        })),
      ];
    })
    .filter(
      (m) =>
        (today === undefined || m.date <= today) &&
        (m.amount > 0 || (first !== null && m.date >= first)),
    );
}

/**
 * What is held to pay back each borrowed utang. Replays everything in the order it was recorded: money received after
 * an utang goes to the oldest one first, and a payment uses what is held before anything else.
 */
export function heldForUtang(
  { plan, incomes }: Pick<AppData, "plan" | "incomes">,
  today: string,
): Map<string, number> {
  const held = new Map<string, number>();
  const debts = (plan?.utang ?? [])
    .filter((u) => u.kind === "borrowed" && u.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((u) => ({ ...u, left: u.amount }));
  if (debts.length === 0) return held;

  const events: { at: number; run: () => void }[] = [];
  for (const debt of debts)
    for (const p of debt.payments)
      if (p.date <= today)
        events.push({
          at: p.createdAt,
          run: () => {
            debt.left -= p.amount;
            held.set(debt.id, Math.max(0, (held.get(debt.id) ?? 0) - p.amount));
          },
        });
  for (const income of incomes)
    if (income.date <= today)
      events.push({
        at: income.createdAt,
        run: () => {
          let rest = income.amount;
          for (const { id, left, date, createdAt } of debts) {
            if (createdAt >= income.createdAt || date > income.date) continue;
            const before = held.get(id) ?? 0;
            const more = Math.min(rest, left - before);
            if (more <= 0) continue;
            held.set(id, before + more);
            rest -= more;
          }
        },
      });
  events.sort((a, b) => a.at - b.at).forEach((e) => e.run());
  for (const [id, amount] of held) if (amount === 0) held.delete(id);
  return held;
}

/** What is still owed in each direction. */
export function utangTotals(plan: MaybePlan): { owe: number; owed: number } {
  const totals = { owe: 0, owed: 0 };
  for (const u of plan?.utang ?? [])
    totals[u.kind === "borrowed" ? "owe" : "owed"] += owedOn(u);
  return totals;
}

/** Yuki's answer to "how much do I owe?" */
export function owedReply(plan: MaybePlan): { text: string } {
  const { owe, owed } = utangTotals(plan);
  const who = (kind: Utang["kind"]) =>
    (plan?.utang ?? [])
      .filter((u) => u.kind === kind && owedOn(u) > 0)
      .map((u) => `${u.name} ${formatMoney(owedOn(u))}`)
      .join(", ");
  const parts = [
    owe > 0 && `You owe ${formatMoney(owe)}: ${who("borrowed")}.`,
    owed > 0 && `You're owed ${formatMoney(owed)}: ${who("lent")}.`,
  ].filter(Boolean);
  return { text: parts.join(" ") || "No utang right now, on either side." };
}

/**
 * Closes an utang whose rest will never be paid. The part that was paid stays as it was. The rest becomes spending, or
 * ordinary money, on the day it first moved, so neither the wallets nor what is left changes.
 */
export function writeOff(utang: Utang): {
  left: Utang | null;
  expense?: Omit<Expense, "id">;
  income?: Omit<Income, "id">;
} {
  const { kind, name, date, wallet, createdAt } = utang;
  const amount = owedOn(utang);
  const paid = utang.amount - amount;
  const left = paid > 0 ? { ...utang, amount: paid } : null;
  if (!wallet || amount <= 0) return { left };
  const record = { date, amount, wallet, createdAt };
  return kind === "lent"
    ? {
        left,
        expense: { ...record, category: "Other", note: `Utang: ${name}` },
      }
    : {
        left,
        // Not new money, so none of it is held for an older utang.
        income: { ...record, createdAt: 0, note: `From ${name}` },
      };
}

function checkDate(date: string, today: string, errors: Errors) {
  if (!isValidDate(date)) errors.date = "Choose a valid date.";
  else if (date > today) errors.date = "Choose today or an earlier day.";
}

export function validateUtang(
  draft: {
    kind: Utang["kind"];
    name: string;
    amount: string;
    date: string;
    wallet: Wallet;
    /** The money moved before this was written down. */
    before: boolean;
  },
  today: string,
): Result<UtangFields> {
  const { kind, date, wallet, before } = draft;
  const errors: Errors = {};
  const base = validateReserve(draft);
  if (!base.ok) Object.assign(errors, base.errors);
  checkDate(date, today, errors);
  return base.ok && Object.keys(errors).length === 0
    ? {
        ok: true,
        value: { ...base.value, kind, date, wallet: before ? null : wallet },
      }
    : { ok: false, errors };
}

export function validatePayment(
  draft: { amount: string; date: string; wallet: string },
  utang: Utang,
  today: string,
): Result<PaymentFields> {
  const { date, wallet } = draft;
  const errors: Errors = {};
  const base = validateReserve({ name: "-", amount: draft.amount });
  if (!base.ok) Object.assign(errors, base.errors);
  else if (base.value.amount > owedOn(utang))
    errors.amount = `Only ${formatMoney(owedOn(utang))} is left to pay.`;
  checkDate(date, today, errors);
  if (!errors.date && date < utang.date)
    errors.date = "That is before the utang itself.";
  if (!isWallet(wallet))
    return { ok: false, errors: { ...errors, wallet: "Choose a wallet." } };
  return base.ok && Object.keys(errors).length === 0
    ? { ok: true, value: { amount: base.value.amount, date, wallet } }
    : { ok: false, errors };
}

const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1);

/** The open utang with someone named in the text. The closest name wins, then the oldest. */
export function findUtang(
  plan: MaybePlan,
  text: string,
  kind?: Utang["kind"],
): Utang | null {
  const said = new Set(words(text));
  const [best] = (plan?.utang ?? [])
    .filter((u) => owedOn(u) > 0 && (!kind || u.kind === kind))
    .map((utang) => ({
      utang,
      match: words(utang.name).filter((w) => said.has(w)).length,
    }))
    .filter(({ match }) => match > 0)
    .sort(
      (a, b) =>
        b.match - a.match ||
        a.utang.date.localeCompare(b.utang.date) ||
        a.utang.createdAt - b.utang.createdAt,
    );
  return best?.utang ?? null;
}
