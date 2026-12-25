export const CATEGORIES = [
  "Food",
  "Transport",
  "School",
  "Load/Data",
  "Boarding",
  "Personal",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const WALLETS = ["Cash", "GCash", "Maya", "GoTyme"] as const;
export type Wallet = (typeof WALLETS)[number];

/** All amounts are integer centavos. All dates are local calendar days, YYYY-MM-DD. */
export interface ReserveFields {
  name: string;
  amount: number;
  /** The day a bill is due, if there is one. It never changes the budget, because the whole bill is already held back. */
  due?: string;
}

/** A bill being held back, or money that has not arrived yet. */
export interface Reserve extends ReserveFields {
  id: string;
}

/** Something being saved for. What is saved is held back from the daily amount. */
export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
}

export interface UtangPayment {
  id: string;
  date: string;
  amount: number;
  wallet: Wallet;
  createdAt: number;
}

/** Money owed to someone, or by someone. It is neither spending nor money received. */
export interface Utang {
  id: string;
  kind: "borrowed" | "lent";
  /** Who it is with. */
  name: string;
  amount: number;
  date: string;
  /** Where the money went in or came out. Null when that happened before it was written down, so nothing moves. */
  wallet: Wallet | null;
  createdAt: number;
  /** Settled ones are kept, because their moves still make up what the wallets hold. */
  payments: UtangPayment[];
}

export type UtangFields = Omit<Utang, "id" | "createdAt" | "payments">;
export type PaymentFields = Omit<UtangPayment, "id" | "createdAt">;

export interface Plan {
  /** The last day the money must last through. Null until chosen. */
  until: string | null;
  /** Bills held back until paid. */
  setAside: Reserve[];
  savings: number;
  /** Money expected on an unknown day. Never counted until it arrives. */
  waiting: Reserve[];
  /** Missing on plans saved before goals existed. */
  goals?: Goal[];
  /** Missing on plans saved before utang existed. */
  utang?: Utang[];
}

export const EMPTY_PLAN: Plan = {
  until: null,
  setAside: [],
  savings: 0,
  waiting: [],
};

export interface IncomeFields {
  date: string;
  amount: number;
  note: string;
  /** Where the money went in or came out. */
  wallet: Wallet;
}

export interface Income extends IncomeFields {
  id: string;
  createdAt: number;
}

export interface ExpenseFields extends IncomeFields {
  category: Category;
}

export interface Expense extends ExpenseFields {
  id: string;
  createdAt: number;
}

/** Moving money between wallets. It never changes the budget. */
export interface TransferFields {
  date: string;
  amount: number;
  from: Wallet;
  to: Wallet;
  /** The expense that recorded this move's fee, if there was one. */
  feeId?: string;
}

export interface Transfer extends TransferFields {
  id: string;
  createdAt: number;
}

export interface AppData {
  /** What Yuki calls the user. Missing until chosen. */
  nickname?: string;
  plan: Plan | null;
  incomes: Income[];
  expenses: Expense[];
  transfers: Transfer[];
}

export const isCategory = (v: unknown): v is Category =>
  (CATEGORIES as readonly unknown[]).includes(v);
export const isWallet = (v: unknown): v is Wallet =>
  (WALLETS as readonly unknown[]).includes(v);
