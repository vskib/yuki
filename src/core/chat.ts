import { computeBudget, overspend, sum, type Budget } from "./budget";
import { addDays, formatDay } from "./dates";
import { MAX_NAME, MAX_NOTE } from "./forms";
import { catSays } from "./message";
import { formatMoney, MAX_CENTAVOS } from "./money";
import { almost, normalize, takeDate } from "./phrases";
import {
  WALLETS,
  type AppData,
  type Category,
  type Expense,
  type ExpenseFields,
  type Reserve,
  type Utang,
  type Wallet,
} from "./types";
import { findUtang } from "./utang";
import { lastWallet, walletBalances } from "./wallets";

/** What was understood about money that changed hands, to fill in a form with. */
export interface PaymentStart {
  amount: number;
  date: string;
  wallet?: Wallet;
}
export interface UtangStart extends PaymentStart {
  kind: Utang["kind"];
  /** Empty when no one was named. */
  name: string;
}

/** What a message to Yuki means. Anything uncertain is `unclear`, so a guess is never saved. */
export type Reading =
  | { kind: "log"; expenses: ExpenseFields[] }
  /** Matches a bill or goal already set aside, which would be counted twice if simply logged. */
  | { kind: "held"; held: Reserve; expense: ExpenseFields }
  | { kind: "ask"; expense: ExpenseFields }
  | { kind: "left"; wallet?: Wallet }
  | ({ kind: "spent" } & Range)
  | { kind: "income" }
  /** Borrowing or lending. Always checked in the form before it is saved. */
  | { kind: "utang"; start: UtangStart }
  /** Paying back. `instead` is what it could be if it is not about that utang. */
  | {
      kind: "payback";
      utang: Utang;
      start: PaymentStart;
      instead?: ExpenseFields | "income";
    }
  /** Asking how much is owed. */
  | { kind: "owed" }
  | { kind: "move" }
  /** Only a length of time, like "2 weeks": how long the money should last, not something bought. */
  | { kind: "length" }
  | { kind: "unclear"; text: string };

export interface Range {
  from: string;
  to: string;
  category?: Category;
}

export interface Reply {
  text: string;
  bad?: boolean;
}

const HELP =
  "Tell me what you bought and how much, like “jeep 26”. You can also ask “can I buy shoes 450?” or “how much is left?”";

const KEYWORDS: [Category, string][] = [
  [
    "Transport",
    "jeep|jeepney|bus|tricycle|trike|traysikel|grab|taxi|angkas|joyride|moveit|fare|pamasahe|commute|transportation|transport|train|mrt|lrt|uv express|van|gas|gasolina|diesel|parking|toll|barko|ferry",
  ],
  ["Load/Data", "load|data|wifi|internet|promo|globe|smart|tnt|dito"],
  [
    "School",
    "print|printing|school|book|libro|notebook|photocopy|xerox|project|lab|pen|ballpen|pencil|lapis|paper|papel|tuition|uniform|bond paper|thesis|module",
  ],
  [
    "Boarding",
    "rent|upa|renta|boarding|dorm|water bill|electric|electricity|electric bill|kuryente|meralco|laundry|labada",
  ],
  [
    "Personal",
    "shampoo|conditioner|soap|sabon|toothpaste|toothbrush|deodorant|lotion|napkin|tissue|haircut|gupit|shoe|sapatos|slipper|tsinelas|shirt|clothe|damit|pants|pantalon|short|sock|medyas|bag|medicine|gamot|vitamin|checkup|skincare|makeup",
  ],
  [
    "Food",
    "lunch|dinner|breakfast|brunch|snack|food|pagkain|rice|kanin|bigas|coffee|kape|merienda|meryenda|milk ?tea|tea|drink|inumin|ulam|siomai|siopao|burger|bread|tinapay|pandesal|almusal|tanghalian|hapunan|water|tubig|tuna|sardinas|chicken|manok|pork|baboy|beef|fish|isda|gulay|vegetable|pizza|fries|spaghetti|sandwich|ramen|pasta|noodle|pancit|lugaw|fishball|kwek ?kwek|turon|banana|fruit|prutas|grocerie|grocery|palengke|jollibee|mcdo|kfc|chowking|inasal|egg|itlog|juice|softdrink|soda|coke|ice cream|chocolate|chip|cake|karinderya|canteen",
  ],
];
/** First match wins. Whole words only, so "train" is not found in "training". */
const PATTERNS = KEYWORDS.map(([category, list]): [Category, RegExp] => [
  category,
  new RegExp(`\\b(?:${list})s?\\b`),
]);
const SPELLINGS = KEYWORDS.flatMap(([category, list]) =>
  list
    .split("|")
    .filter((w) => /^\w{5,}$/.test(w))
    .map((word) => ({ category, word })),
);

const findCategory = (text: string) =>
  PATTERNS.find(([, pattern]) => pattern.test(text))?.[0];
/** Forgives one typing slip in a longer word. Only ever used to pick a category. */
const guessCategory = (text: string) =>
  findCategory(text) ??
  SPELLINGS.find(({ word }) =>
    text.split(/\W+/).some((typed) => typed.length > 4 && almost(typed, word)),
  )?.category;

const QUESTION =
  /\?|\bafford\b|^(?:can|could|should|may) (?:i|we)\b|^(?:pwede|puwede|kaya|kasya|makakabili)\b|\b(?:want|planning|gusto)\b/;
const LEFT =
  /\b(?:how much|magkano|left|balance|natira|natitira|budget|pera ko|pera pa)\b/;
const SPENT =
  /\b(?:how much|magkano|what|total)\b.*\b(?:spen[dt]|gastos|nagastos|ginastos)\b/;
const INCOME =
  /\b(?:received?|gave me|allowance|baon|salary|sweldo|sahod|refund(?:ed)?|natanggap|nakatanggap|binigyan ako|bigay (?:ni|ng|galing)|padala (?:ni|galing))\b|\bgot\b.*\bfrom\b|^(?:i )?got (?:₱|php|p)? ?[\d.,]+k?(?: ?(?:php|pesos?|p))?$/;
const MOVE =
  /\b(?:move|moved|transfer|transferred|lipat|nilipat|inilipat|cash ?in|cash ?out|withdraw|withdrew)\b/;
const LENT =
  /\b(?:lent|lend|loaned|pinahiram|nagpahiram|pinautang|nagpautang|pautang)\b|\bowes? me\b|\butang (?:ni|si)\b/;
const LENT_TO_ME =
  /\b(?:lent|lend|loaned) me\b|\b(?:pinahiram|pinautang)(?: \w+)? ako\b/;
const BORROWED =
  /\b(?:borrow|borrowed|umutang|nangutang|inutang|hiniram|nanghiram|humiram|utang)\b|\bi owe\b/;
/** Someone else did the borrowing: "Ben borrowed 200", "umutang si Ben". */
const BY_OTHERS =
  /\bfrom me\b|\b(?:si|ni)\b|^(?!(?:i|we|just|already|have|had|today|also|yuki)\b)[^\s\d]+(?: \w+)? borrow(?:ed)?\b/;
/** The user did, whatever comes before it: "today I borrowed 500", "also borrowed 500 from Ana". */
const BY_ME = /\bi (?:\w+ )?borrow(?:ed)?\b|\bfrom (?!me\b|my\b)/;
const PAID_BACK =
  /\b(?:paid|pays?|gave|returned)\b.*\bback\b|\bpaid me\b|\bi?binalik\b|\bsinauli\b|\b(?:paid|pay|\w*bayad\w*)\b.*\butang\b|\butang\b.*\b(?:paid|\w*bayad\w*)\b|\bbinayaran (?:na )?(?:ako|ni)\b|\bnagbayad (?:na )?si\b/;
const PAID = /\b(?:paid|pay|gave|\w*bayad\w*|binayaran|bigay|binigay)\b/;
const OWED = /\b(?:owe[sd]?|utang|debts?)\b/;
/** Words around the person in a message about utang. */
const NOT_A_NAME = new Set(
  "lent lend loaned borrow borrowed owe owes pinahiram nagpahiram pinautang nagpautang pautang umutang nangutang inutang hiniram nanghiram humiram utang me him her them kay si siya money pera cash back just have already by".split(
    " ",
  ),
);
const SAVING = /\b(?:save|saved|saving|ipon|inipon)\b/;
const LENGTH =
  /^(?:(?:for|about|make it|it should|last) )*(?:\d{1,3}_|(?:an?|one|two|three|four|five|six|seven|eight|nine|isang|dalawang|tatlong) )(?:days?|weeks?|months?|araw|linggo|buwan)[.!]*$/;
const UNDO = /^(?:undo|delete|remove|cancel|burahin|oops|mali)\b/;
const EACH = /\b(?:each|per piece|isa|bawat isa)[.!]*$/i;

/** Words around the thing itself. Removed only from the two ends, so "gift for Ana" stays whole. */
const FILLER = new Set(
  "can could should may i we you buy buying bought get got afford still pa spend spent pay paid want planning to log add for on at from with using via a an the my some of ba bang bumili bili bilhin binili nagbayad binayaran kumain uminom nag ng sa ni ako ko po kong this each isa kanina ngayong din rin then pwede kaya kasya gusto na lang today also now ngayon php peso pesos is it please and".split(
    " ",
  ),
);
const WALLET_WORDS =
  /\b(?:(?:from|with|using|via|through|in|on|sa|gamit(?: ang)?) )?(?:my )?(gcash|maya|gotyme|cash)\b/gi;
const AMOUNT =
  /^(₱|php|p)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(k)?(?:php|pesos?|p)?$/i;

const unclear = (text: string): Reading => ({ kind: "unclear", text });
const findWallets = (text: string) =>
  [...text.matchAll(WALLET_WORDS)].map((m) =>
    WALLETS.find((w) => w.toLowerCase() === m[1]!.toLowerCase())!,
  );

/** Whole centavos, without going through a decimal number. */
function centavos(token: string): number | null {
  const match = AMOUNT.exec(token);
  if (!match) return null;
  const [, , pesos = "", cents = "", thousands] = match;
  return (
    (Number(pesos.replaceAll(",", "")) * 100 + Number(cents.padEnd(2, "0"))) *
    (thousands ? 1000 : 1)
  );
}

const MONEY =
  "(?:₱ ?|php ?|p)?\\d[\\d,]*(?:\\.\\d{1,2})?k?(?: ?(?:php|pesos?|p))?";
const SPOKEN = new RegExp(
  `.+?\\s${MONEY}(?:\\s${WALLET_WORDS.source.slice(2, -2)})?(?=[\\s.,]|$)[\\s.,]*`,
  "gi",
);

interface Part {
  amounts: number[];
  /** The words left over: what the money was for. */
  name: string;
  wallets: Wallet[];
}

function readPart(text: string): Part {
  const amounts: number[] = [];
  const rest: string[] = [];
  for (const raw of text.replace(WALLET_WORDS, " ").split(/\s+/)) {
    const token = raw.replace(/^[("“]+|[)"”.,!?;:]+$/g, "");
    const amount = centavos(token);
    if (amount !== null) amounts.push(amount);
    else if (token && token !== "₱") rest.push(token.replaceAll("_", " "));
  }
  const each = EACH.test(text);
  const filler = (word?: string) =>
    word !== undefined && FILLER.has(word.toLowerCase());
  while (filler(rest[0]) && !/^can of\b/i.test(rest.join(" "))) rest.shift();
  while (filler(rest.at(-1))) rest.pop();
  // "2 coffee 45 each"
  const count = amounts[0]! / 100;
  if (
    each &&
    amounts.length === 2 &&
    Number.isInteger(count) &&
    count > 0 &&
    count < 100
  ) {
    amounts.splice(0, 2, count * amounts[1]!);
    rest.unshift(String(count));
  }
  const name = rest.join(" ").slice(0, MAX_NOTE);
  return {
    amounts,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    wallets: findWallets(text),
  };
}

const isWhole = ({ amounts, name }: Part) =>
  amounts.length === 1 && name !== "";

/** Splits "jeep 26, lunch 65", but only when every piece is a full expense by itself. */
function readParts(text: string, known: (name: string) => boolean): Part[] {
  const typed = text
    .split(
      /\s*(?:[;\n+&]|,(?!\d{3}(?!\d))|\.(?=\s)|\b(?:and|at|plus|then|also|tsaka|saka|tapos)\b)\s*/i,
    )
    .filter((p) => /\w/.test(p))
    .map(readPart);
  if (typed.length > 1 && typed.every(isWhole)) return typed;
  // Speech has no commas: "jeep 26 lunch 65". Every name must be familiar, so "size 8 shoes 450" is not split.
  const pieces = text.match(SPOKEN) ?? [];
  const spoken = pieces.map(readPart);
  const tail = readPart(text.slice(pieces.join("").length));
  if (
    spoken.length > 1 &&
    tail.amounts.length === 0 &&
    !tail.name &&
    spoken.every((p) => isWhole(p) && known(p.name))
  )
    return spoken;
  return [readPart(text)];
}

/** Who the money was borrowed from or lent to. Anything after "for" is the reason, not the person. */
function personIn(text: string): string {
  const name = text
    .split(/\b(?:for|para)\b/i)[0]!
    .replace(WALLET_WORDS, " ")
    .split(/\s+/)
    .map((raw) => raw.replace(/^[("“₱]+|[)"”.,!?;:]+$/g, ""))
    .filter((word) => {
      const low = word.toLowerCase();
      return (
        word &&
        centavos(word) === null &&
        !FILLER.has(low) &&
        !NOT_A_NAME.has(low)
      );
    })
    .join(" ")
    .slice(0, MAX_NAME)
    .trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Money borrowed, lent or paid back. Null when the message is about something else. */
function readUtang(
  text: string,
  date: string | null,
  parts: Part[],
  { plan }: AppData,
): Reading | null {
  const low = text.toLowerCase();
  const paidBack = PAID_BACK.test(low);
  const lent = LENT.test(low);
  if (!paidBack && !lent && !BORROWED.test(low)) return null;
  const [amount, another] = parts.flatMap((p) => p.amounts);
  if (another !== undefined)
    return unclear(
      "Send utang in its own message, with one amount, like “lent Ana 200”.",
    );
  if (!amount) return unclear("The amount needs to be above zero.");
  if (amount > MAX_CENTAVOS)
    return unclear(`The most you can enter is ${formatMoney(MAX_CENTAVOS)}.`);
  if (date === null)
    return unclear(
      "That day hasn't come yet, so I didn't write it down. Tell me once the money has moved.",
    );
  const wallet = parts[0]!.wallets[0];
  const start = { amount, date, ...(wallet && { wallet }) };
  if (paidBack) {
    const toMe =
      !/\b(?:kay|ko)\b/.test(low) && /\b(?:me|ako|ni|si|by)\b/.test(low);
    const utang =
      findUtang(plan, text, toMe ? "lent" : "borrowed") ??
      findUtang(plan, text);
    return utang
      ? { kind: "payback", utang, start }
      : unclear(
          "That sounds like utang being paid back, but I can't tell which one. Open it under Utang in the Money tab.",
        );
  }
  const kind =
    !LENT_TO_ME.test(low) &&
    (lent ||
      (!BY_ME.test(low.replace(WALLET_WORDS, " ")) && BY_OTHERS.test(low)))
      ? "lent"
      : "borrowed";
  return { kind: "utang", start: { kind, name: personIn(text), ...start } };
}

/** A bill or goal that shares a real word with what was typed. */
export function findHeld(
  { plan }: AppData,
  { note, amount }: ExpenseFields,
): Reserve | null {
  const typed = new Set(
    note
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3),
  );
  const match = [...(plan?.setAside ?? []), ...(plan?.goals ?? [])].find(
    ({ name }) =>
      name
        .toLowerCase()
        .split(/\W+/)
        .some((w) => typed.has(w)),
  );
  return match ? { id: match.id, name: match.name, amount } : null;
}

export function readMessage(
  input: string,
  data: AppData,
  today: string,
): Reading {
  const whole = normalize(input);
  const { date, text } = takeDate(whole, today);
  const low = text.toLowerCase();
  if (UNDO.test(low))
    return unclear(
      "To change or delete something, tap the expense here or in History.",
    );
  if (LENGTH.test(low)) return { kind: "length" };
  const before = (name: string) =>
    data.expenses.find(
      (e) => e.note.trim().toLowerCase() === name.toLowerCase(),
    );
  const parts = readParts(text, (name) =>
    Boolean(findCategory(name.toLowerCase()) || before(name)),
  );
  const { amounts, name, wallets } = parts[0]!;
  const question = QUESTION.test(low);

  if (amounts.length === 0) {
    if (OWED.test(low)) return { kind: "owed" };
    if (SPENT.test(low) && !/\b(?:can|could|pwede|left)\b/.test(low)) {
      const category = findCategory(low);
      const from = /\b(?:week|linggo)\b/.test(low)
        ? addDays(today, -6)
        : /\b(?:month|buwan)\b/.test(low)
          ? `${today.slice(0, 8)}01`
          : null;
      return {
        kind: "spent",
        from: from ?? date ?? today,
        to: from ? today : (date ?? today),
        ...(category && { category }),
      };
    }
    if (LEFT.test(low))
      return { kind: "left", ...(wallets[0] && { wallet: wallets[0] }) };
    if (MOVE.test(low)) return { kind: "move" };
    const known = name && (findCategory(low) || before(name));
    return unclear(
      known || question || /\d/.test(low)
        ? `How much is it? Write the price too, like “${name && !/\d/.test(name) ? name.toLowerCase() : "lunch"} 65”.`
        : HELP,
    );
  }
  if (!question) {
    const utang = readUtang(text, date, parts, data);
    if (utang) return utang;
    if (MOVE.test(low) || parts.some((p) => new Set(p.wallets).size > 1))
      return { kind: "move" };
    if (INCOME.test(low)) {
      const from = findUtang(data.plan, text, "lent");
      return from && date && amounts.length === 1 && amounts[0]! > 0
        ? {
            kind: "payback",
            utang: from,
            start: {
              amount: amounts[0]!,
              date,
              ...(wallets[0] && { wallet: wallets[0] }),
            },
            instead: "income",
          }
        : { kind: "income" };
    }
    if (SAVING.test(low))
      return unclear(
        "Savings aren't spending, so I didn't log that. You can put money in savings or a goal in the Money tab.",
      );
  }
  if (parts.length === 1 && amounts.length > 1)
    return unclear(
      "I see more than one number, so I'm not sure of the price. Send one price for each thing, like “jeep 26, lunch 65”.",
    );
  if (question && parts.length > 1)
    return unclear(
      "Ask me about one thing at a time, like “can I buy shoes 450?”",
    );
  if (parts.some((p) => p.amounts[0] === 0))
    return unclear("The price needs to be above zero.");
  if (parts.some((p) => p.amounts[0]! > MAX_CENTAVOS))
    return unclear(`The most you can enter is ${formatMoney(MAX_CENTAVOS)}.`);
  if (!name && !question)
    return unclear(
      `What was the ${formatMoney(amounts[0]!)} for? Write it like “lunch 65”.`,
    );

  if (!question && date === null)
    return unclear(
      "That day hasn't come yet, so I didn't log it. Tell me once you've paid. You can also ask “can I buy shoes 450?”",
    );
  const expenses = parts.map(
    ({ amounts: [amount], name: note, wallets: [wallet] }): ExpenseFields => {
      const last = note ? before(note) : undefined;
      const category =
        last?.category ?? guessCategory(note.toLowerCase()) ?? "Other";
      return {
        date: (!question && date) || today,
        amount: amount!,
        category,
        note,
        wallet: wallet ?? last?.wallet ?? lastWallet(data.expenses),
      };
    },
  );
  if (question) return { kind: "ask", expense: expenses[0]! };

  const to =
    PAID.test(low) &&
    (findUtang(data.plan, text, "borrowed") ?? findUtang(data.plan, text));
  if (to) {
    if (expenses.length > 1)
      return unclear(
        `You have utang with ${to.name}. Send that payment in its own message so it isn't logged as spending.`,
      );
    const [expense] = expenses as [ExpenseFields];
    const { amount, date, wallet } = expense;
    return {
      kind: "payback",
      utang: to,
      start: { amount, date, wallet },
      instead: expense,
    };
  }
  for (const expense of expenses) {
    const held = findHeld(data, expense);
    if (held)
      return expenses.length > 1
        ? unclear(
            `${held.name} is money you set aside. Send it in its own message so it isn't counted twice.`,
          )
        : { kind: "held", held, expense };
  }
  return { kind: "log", expenses };
}

/** What Yuki says once expenses are saved. `budget` already includes them. */
export function afterLogging(budget: Budget, count: number): Reply {
  const logged =
    count === 1
      ? "Logged."
      : count === 2
        ? "Logged both."
        : `Logged all ${count}.`;
  if (overspend(budget))
    return { text: `${logged} ${catSays(budget).text}`, bad: true };
  return {
    text: `${logged} ${budget.status === "active" ? `${formatMoney(budget.safeToday)} left today.` : catSays(budget).text}`,
  };
}

export function statusReply(
  data: AppData,
  today: string,
  wallet?: Wallet,
): Reply {
  if (wallet)
    return {
      text: `Your ${wallet} has ${formatMoney(walletBalances(data, today)[wallet])}.`,
    };
  const budget = computeBudget(data, today);
  if (overspend(budget)) return { text: catSays(budget).text, bad: true };
  if (budget.status !== "active") return { text: catSays(budget).text };
  const { safeToday, moneyLeft, until, spentToday } = budget;
  return {
    text: `You have ${formatMoney(safeToday)} left today, and ${formatMoney(moneyLeft)} to last until ${formatDay(until, "short")}. You spent ${formatMoney(spentToday)} today.`,
  };
}

/** Adds up spending over the days asked about. */
export function spentReply(
  expenses: readonly Expense[],
  today: string,
  { from, to, category }: Range,
): Reply {
  const total = sum(
    expenses.filter(
      (e) =>
        e.date >= from &&
        e.date <= to &&
        (!category || e.category === category),
    ),
  );
  const when =
    from === to
      ? to === today
        ? "today"
        : to === addDays(today, -1)
          ? "yesterday"
          : `on ${formatDay(to, "short")}`
      : from === `${today.slice(0, 8)}01`
        ? "this month"
        : "in the last 7 days";
  return {
    text: `You spent ${total ? formatMoney(total) : "nothing"}${category ? ` on ${category}` : ""} ${when}.`,
  };
}
