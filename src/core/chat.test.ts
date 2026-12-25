import { describe, expect, it } from "vitest";
import { afterLogging, readMessage, spentReply, statusReply } from "./chat";
import { computeBudget } from "./budget";
import type { AppData, Expense, Utang } from "./types";

const today = "2026-12-16";
const past = (over: Partial<Expense>): Expense => ({
  id: over.note ?? "e",
  date: "2026-12-15",
  amount: 100,
  category: "Other",
  note: "",
  wallet: "Cash",
  createdAt: 1,
  ...over,
});
const base: AppData = {
  plan: { until: "2026-12-25", setAside: [], savings: 0, waiting: [] },
  incomes: [
    {
      id: "i",
      date: "2026-12-10",
      amount: 200000,
      note: "",
      wallet: "Cash",
      createdAt: 1,
    },
  ],
  expenses: [],
  transfers: [],
};
const read = (text: string, over: Partial<AppData> = {}) =>
  readMessage(text, { ...base, ...over }, today);
const log = (
  amount: number,
  category: string,
  note: string,
  wallet = "Cash",
  date = today,
) => ({ amount, category, note, wallet, date });

describe("logging", () => {
  it.each([
    ["lunch 65", log(6500, "Food", "Lunch")],
    ["coffee 45 gcash", log(4500, "Food", "Coffee", "GCash")],
    ["Grab 120.50 maya", log(12050, "Transport", "Grab", "Maya")],
    [
      "spent ₱45 on coffee using my GCash",
      log(4500, "Food", "Coffee", "GCash"),
    ],
    ["I paid php 1,250.75 for books", log(125075, "School", "Books")],
    ["load 99 pesos", log(9900, "Load/Data", "Load")],
    ["99php load", log(9900, "Load/Data", "Load")],
    ["shoes 1.5k", log(150000, "Personal", "Shoes")],
    ["pamasahe 26", log(2600, "Transport", "Pamasahe")],
    ["gift for Ana 200", log(20000, "Other", "Gift for Ana")],
    ["mac and cheese 120", log(12000, "Other", "Mac and cheese")],
    ["can of tuna 45", log(4500, "Food", "Can of tuna")],
    ["got coffee 45", log(4500, "Food", "Coffee")],
    ["got 45 coffee", log(4500, "Food", "Coffee")],
    ["snacks at 7 eleven 45", log(4500, "Food", "Snacks at 7-eleven")],
    ["yesterday lunch 65", log(6500, "Food", "Lunch", "Cash", "2026-12-15")],
    ["lunch 65 kahapon", log(6500, "Food", "Lunch", "Cash", "2026-12-15")],
  ])("%s", (text, fields) =>
    expect(read(text)).toEqual({ kind: "log", expenses: [fields] }),
  );

  it.each([
    "jeep 26, lunch 65",
    "jeep 26 and lunch 65",
    "jeep 26 + lunch 65",
    "jeep 26,lunch 65",
  ])("reads two at once: %s", (text) =>
    expect(read(text)).toEqual({
      kind: "log",
      expenses: [log(2600, "Transport", "Jeep"), log(6500, "Food", "Lunch")],
    }),
  );

  it("keeps each wallet with its own expense", () => {
    expect(read("jeep 26, lunch 65 gcash")).toEqual({
      kind: "log",
      expenses: [
        log(2600, "Transport", "Jeep"),
        log(6500, "Food", "Lunch", "GCash"),
      ],
    });
    expect(read("jeep 26 cash, lunch 65 gcash")).toEqual({
      kind: "log",
      expenses: [
        log(2600, "Transport", "Jeep"),
        log(6500, "Food", "Lunch", "GCash"),
      ],
    });
    expect(read("jeep 26 maya and lunch 65 gcash")).toEqual({
      kind: "log",
      expenses: [
        log(2600, "Transport", "Jeep", "Maya"),
        log(6500, "Food", "Lunch", "GCash"),
      ],
    });
  });

  it.each([
    "jeep 26 lunch 65",
    "Jeep 26. Lunch 65.",
    "jeep twenty six lunch sixty five",
    "Jeep 26 pesos then lunch 65 pesos",
    "jeep 26 tapos lunch 65",
    "jeep 26 at lunch 65",
    "jeep 26 lunch 65 today",
  ])("reads speech, which has no commas: %s", (text) =>
    expect(read(text)).toEqual({
      kind: "log",
      expenses: [log(2600, "Transport", "Jeep"), log(6500, "Food", "Lunch")],
    }),
  );
  it("keeps wallets apart in speech", () =>
    expect(read("jeep 26 cash lunch 65 G cash")).toEqual({
      kind: "log",
      expenses: [
        log(2600, "Transport", "Jeep"),
        log(6500, "Food", "Lunch", "GCash"),
      ],
    }));

  it.each([
    ["lunch one hundred twenty", 12000],
    ["lunch one fifty", 15000],
    ["lunch two hundred and five", 20500],
    ["lunch one thousand two hundred", 120000],
    ["lunch a hundred", 10000],
    ["lunch bente", 2000],
    ["lunch bente singko", 2500],
    ["lunch singkwenta pesos", 5000],
    ["lunch isang daan", 10000],
    ["lunch apat na raan", 40000],
    ["lunch limampu't lima", 5500],
    ["lunch dalawang libo", 200000],
    ["lunch five pesos", 500],
    ["lunch sixty-five", 6500],
    ["lunch twenty-five.", 2500],
  ])("number words: %s", (text, amount) =>
    expect(read(text)).toEqual({
      kind: "log",
      expenses: [log(amount, "Food", "Lunch")],
    }),
  );
  it("leaves small counting words alone", () => {
    expect(read("lunch for two")).toMatchObject({ kind: "unclear" });
    expect(read("one coffee 45")).toEqual({
      kind: "log",
      expenses: [log(4500, "Food", "One coffee")],
    });
    expect(read("seven eleven snacks fifty")).toEqual({
      kind: "log",
      expenses: [log(5000, "Food", "7-eleven snacks")],
    });
  });

  it.each([
    ["bumili ako ng kape 45", "Food", "Kape"],
    ["nagbayad ako ng kuryente 45", "Boarding", "Kuryente"],
    ["kumain sa Jollibee 45", "Food", "Jollibee"],
    ["pa-gupit 45", "Personal", "Pa-gupit"],
    ["bread 2 pcs 45", "Food", "Bread 2 pcs"],
    ["2 cups rice 45", "Food", "2 cups rice"],
    ["lucnh 45", "Food", "Lucnh"],
    ["cofee 45", "Food", "Cofee"],
    ["commute 45", "Transport", "Commute"],
  ])("understands %s", (text, category, note) =>
    expect(read(text)).toEqual({
      kind: "log",
      expenses: [log(4500, category, note)],
    }),
  );
  it('multiplies only when told "each"', () => {
    expect(read("2 coffee 45 each")).toEqual({
      kind: "log",
      expenses: [log(9000, "Food", "2 coffee")],
    });
    expect(read("3 siomai 10 isa")).toEqual({
      kind: "log",
      expenses: [log(3000, "Food", "3 siomai")],
    });
  });
  it.each([
    ["paymaya", "Maya"],
    ["g-cash", "GCash"],
    ["go tyme", "GoTyme"],
    ["go time", "GoTyme"],
  ])("hears %s", (said, wallet) =>
    expect(read(`lunch 65 ${said}`)).toEqual({
      kind: "log",
      expenses: [log(6500, "Food", "Lunch", wallet)],
    }),
  );

  // Today is Wednesday, December 16.
  it.each([
    ["dec 12 lunch 65", "2026-12-12"],
    ["lunch 65 on December 12th", "2026-12-12"],
    ["monday lunch 65", "2026-12-14"],
    ["lunch 65 last wednesday", "2026-12-09"],
    ["wednesday lunch 65", "2026-12-16"],
    ["lunch 65 noong biyernes", "2026-12-11"],
    ["lunch 65 2 days ago", "2026-12-14"],
    ["lunch 65 kanina", "2026-12-16"],
    ["nov 30 lunch 65", "2026-11-30"],
  ])("dates: %s", (text, date) =>
    expect(read(text)).toEqual({
      kind: "log",
      expenses: [log(6500, "Food", "Lunch", "Cash", date)],
    }),
  );
  it("finds last year in January", () =>
    expect(readMessage("dec 30 lunch 65", base, "2027-01-02")).toEqual({
      kind: "log",
      expenses: [log(6500, "Food", "Lunch", "Cash", "2026-12-30")],
    }));

  it("remembers how the same thing was logged before", () => {
    const expenses = [
      past({ note: "Mang Inasal", category: "Food", wallet: "Maya" }),
      past({ note: "Later", wallet: "GoTyme", createdAt: 9 }),
    ];
    expect(read("mang inasal 150", { expenses })).toEqual({
      kind: "log",
      expenses: [log(15000, "Food", "Mang inasal", "Maya")],
    });
    // Something new comes from the wallet used last, as in the expense form.
    expect(read("stickers 20", { expenses })).toEqual({
      kind: "log",
      expenses: [log(2000, "Other", "Stickers", "GoTyme")],
    });
  });
});

describe("never guesses with money", () => {
  it.each([
    "2 coffee 90",
    "size 8 shoes 450",
    "room 5 rent 1500",
    "coffee 2 for 90",
    "paid 100 change 35",
  ])("two numbers in one expense: %s", (text) =>
    expect(read(text)).toMatchObject({
      kind: "unclear",
      text: expect.stringMatching(/more than one number/i),
    }),
  );
  it.each([
    ["45", /₱45.00 for/],
    ["45 gcash", /₱45.00 for/],
    ["coffee", /how much/i],
    ["lunch 0", /above zero/i],
    ["hello", /jeep 26/],
    ["lunch 99999999999", /most you can/i],
    ["lunch 45.555", /how much/i],
  ])("%s", (text, says) =>
    expect(read(text)).toMatchObject({
      kind: "unclear",
      text: expect.stringMatching(says),
    }),
  );
  it.each([
    "got 500 from papa",
    "received 500",
    "papa gave me 500",
    "allowance 3500 gcash",
    "refund 100",
    "I got ₱500",
  ])("money coming in is not spending: %s", (text) =>
    expect(read(text)).toEqual({ kind: "income" }),
  );
  it.each([
    "transfer 500 gcash to maya",
    "moved 200 from cash to gcash",
    "cash in 500 gcash",
    "withdraw 1000",
    "500 gcash to cash",
  ])("moving money is not spending: %s", (text) =>
    expect(read(text)).toEqual({ kind: "move" }),
  );
  it.each([
    "2 weeks",
    "1 month",
    "14 days",
    "for 2 weeks",
    "a week",
    "two weeks",
    "fourteen days",
    "make it last 30 days",
    "2 linggo",
    "isang buwan",
    "2 weeks.",
  ])("how long money should last is not spending: %s", (text) =>
    expect(read(text)).toEqual({ kind: "length" }),
  );
  it.each([
    ["load 2 weeks 99", log(9900, "Load/Data", "Load 2 weeks")],
    ["netflix 1 month 149", log(14900, "Other", "Netflix 1 month")],
  ])("a length inside an expense is not its price: %s", (text, fields) =>
    expect(read(text)).toEqual({ kind: "log", expenses: [fields] }),
  );
  it("savings are not spending", () =>
    expect(read("saved 100 for headphones")).toMatchObject({
      kind: "unclear",
      text: expect.stringMatching(/Money tab/),
    }));

  it("spots a bill or goal already set aside, so it is not counted twice", () => {
    const plan = {
      ...base.plan!,
      setAside: [{ id: "b", name: "Boarding house", amount: 150000 }],
      goals: [{ id: "g", name: "Headphones", target: 180000, saved: 65000 }],
    };
    expect(read("boarding 1500 gcash", { plan })).toEqual({
      kind: "held",
      held: { id: "b", name: "Boarding house", amount: 150000 },
      expense: log(150000, "Boarding", "Boarding", "GCash"),
    });
    expect(read("bought headphones 1750", { plan })).toMatchObject({
      kind: "held",
      held: { id: "g", name: "Headphones", amount: 175000 },
    });
    expect(read("jeep 26, boarding 1500", { plan })).toMatchObject({
      kind: "unclear",
      text: expect.stringContaining("Boarding house"),
    });
    expect(read("lunch 65", { plan })).toMatchObject({ kind: "log" });
  });
});

describe("days that have not come", () => {
  it.each(["tomorrow lunch 65", "dec 25 gift 200", "lunch 65 bukas"])(
    "%s",
    (text) =>
      expect(read(text)).toMatchObject({
        kind: "unclear",
        text: expect.stringMatching(/hasn't come/),
      }),
  );
});
it("tells how to undo", () =>
  expect(read("undo")).toMatchObject({
    kind: "unclear",
    text: expect.stringMatching(/tap the expense/i),
  }));
it.each([
  "binigyan ako ni papa 500",
  "bigay ni mama 500",
  "nakatanggap ako 500",
])("Tagalog money coming in is not spending: %s", (text) =>
  expect(read(text)).toEqual({ kind: "income" }),
);
it("giving money away is spending", () =>
  expect(read("bigay kay Ana 200")).toMatchObject({ kind: "log" }));
it("nilipat 200 gcash", () =>
  expect(read("nilipat 200 gcash")).toEqual({ kind: "move" }));

describe("questions", () => {
  it.each([
    "can I buy shoes 450?",
    "can i afford shoes 450",
    "shoes 450?",
    "Should I buy shoes for ₱450",
    "pwede ba bumili ng shoes 450",
    "I want to buy shoes 450",
  ])("%s only asks", (text) =>
    expect(read(text)).toEqual({
      kind: "ask",
      expense: log(45000, "Personal", "Shoes"),
    }),
  );
  it.each([
    "pwede ko bang bilhin shoes 450",
    "pwede pa ba ako bumili ng sapatos na 450",
    "kaya ko ba shoes 450",
    "can I buy shoes four hundred fifty",
  ])("%s asks too", (text) =>
    expect(read(text)).toMatchObject({
      kind: "ask",
      expense: { amount: 45000, category: "Personal" },
    }),
  );
  it.each([
    ["how much did I spend today?", { from: today, to: today }],
    ["magkano nagastos ko kahapon", { from: "2026-12-15", to: "2026-12-15" }],
    [
      "how much did I spend on food this week",
      { from: "2026-12-10", to: today, category: "Food" },
    ],
    ["what did I spend this month", { from: "2026-12-01", to: today }],
  ])("%s", (text, range) =>
    expect(read(text)).toEqual({ kind: "spent", ...range }),
  );
  it("how much can I spend today", () =>
    expect(read("how much can I spend today?")).toEqual({ kind: "left" }));
  it("needs one price", () => {
    expect(read("can I buy shoes?")).toMatchObject({
      kind: "unclear",
      text: expect.stringMatching(/how much/i),
    });
    expect(read("can I buy shoes 450 and socks 90?")).toMatchObject({
      kind: "unclear",
      text: expect.stringMatching(/one thing/i),
    });
  });
  it.each(["how much is left?", "magkano pa", "balance", "how much do I have"])(
    "%s",
    (text) => expect(read(text)).toEqual({ kind: "left" }),
  );
  it("asks about one wallet", () =>
    expect(read("how much is in gcash?")).toEqual({
      kind: "left",
      wallet: "GCash",
    }));
});

describe("replies", () => {
  const budget = (over: Partial<AppData> = {}) =>
    computeBudget({ ...base, ...over }, today);
  const spend = (amount: number) => [past({ date: today, amount })];
  it("says what is left after logging", () => {
    expect(afterLogging(budget({ expenses: spend(6500) }), 1)).toEqual({
      text: "Logged. ₱135.00 left today.",
    });
    expect(afterLogging(budget({ expenses: spend(6500) }), 2)).toEqual({
      text: "Logged both. ₱135.00 left today.",
    });
    expect(afterLogging(budget({ expenses: spend(6500) }), 3).text).toMatch(
      /^Logged all 3\. /,
    );
    expect(afterLogging(budget({ expenses: spend(24550) }), 1)).toEqual({
      text: "Logged. You're ₱45.50 over today's limit. The days ahead will have a little less.",
      bad: true,
    });
    expect(afterLogging(budget({ incomes: [] }), 1).text).toMatch(
      /^Logged\. Add the money/,
    );
    expect(afterLogging(budget({ plan: null }), 1).text).toMatch(
      /^Logged\. You have ₱2,000\.00\. Tell me/,
    );
  });
  it("adds up past spending", () => {
    const expenses = [
      past({ amount: 6500, category: "Food", date: today }),
      past({ amount: 2600, category: "Transport" }),
    ];
    expect(
      spentReply(expenses, today, { from: "2026-12-10", to: today }),
    ).toEqual({ text: "You spent ₱91.00 in the last 7 days." });
    expect(
      spentReply(expenses, today, { from: today, to: today, category: "Food" }),
    ).toEqual({ text: "You spent ₱65.00 on Food today." });
    expect(
      spentReply(expenses, today, { from: "2026-12-15", to: "2026-12-15" }),
    ).toEqual({ text: "You spent ₱26.00 yesterday." });
    expect(
      spentReply(expenses, today, { from: "2026-12-01", to: today }),
    ).toEqual({ text: "You spent ₱91.00 this month." });
    expect(spentReply([], today, { from: today, to: today })).toEqual({
      text: "You spent nothing today.",
    });
  });
  it("answers how much is left", () => {
    expect(statusReply({ ...base, expenses: spend(6500) }, today)).toEqual({
      text: "You have ₱135.00 left today, and ₱1,935.00 to last until Dec 25, 2026. You spent ₱65.00 today.",
    });
    expect(statusReply(base, today, "Cash")).toEqual({
      text: "Your Cash has ₱2,000.00.",
    });
    expect(
      statusReply({ ...base, expenses: spend(24550) }, today),
    ).toMatchObject({ bad: true });
  });
});

describe("utang", () => {
  const start = (
    kind: string,
    name: string,
    amount: number,
    wallet?: string,
    date = today,
  ) => ({
    kind: "utang",
    start: { kind, name, amount, date, ...(wallet && { wallet }) },
  });
  it.each([
    ["borrowed 500 from Ana", start("borrowed", "Ana", 50000)],
    [
      "I borrowed 500 from Ana to gcash",
      start("borrowed", "Ana", 50000, "GCash"),
    ],
    ["Ana lent me 500", start("borrowed", "Ana", 50000)],
    ["I owe Ana 500", start("borrowed", "Ana", 50000)],
    ["umutang ako kay Tita Baby ng 500", start("borrowed", "Tita Baby", 50000)],
    ["utang ko kay Ana 500", start("borrowed", "Ana", 50000)],
    ["borrowed 500", start("borrowed", "", 50000)],
    ["lent Ana 200", start("lent", "Ana", 20000)],
    ["lent ben 200 for lunch", start("lent", "Ben", 20000)],
    [
      "yesterday I lent Ben 200 gcash",
      start("lent", "Ben", 20000, "GCash", "2026-12-15"),
    ],
    ["Ben borrowed 200", start("lent", "Ben", 20000)],
    ["today I borrowed 500 from Ana", start("borrowed", "Ana", 50000)],
    ["today borrowed 500", start("borrowed", "", 50000)],
    ["also borrowed 500 from Ana", start("borrowed", "Ana", 50000)],
    ["Ben borrowed 200 from me", start("lent", "Ben", 20000)],
    ["Ben borrowed 200 from my gcash", start("lent", "Ben", 20000, "GCash")],
    ["Ben owes me 200", start("lent", "Ben", 20000)],
    ["pinahiram ko si Ben ng 200", start("lent", "Ben", 20000)],
    ["umutang si Ben 200", start("lent", "Ben", 20000)],
    ["pautang kay Ben 200", start("lent", "Ben", 20000)],
  ])("%s", (text, reading) => expect(read(text)).toEqual(reading));

  const owes = (id: string, kind: Utang["kind"], name: string): Utang => ({
    id,
    kind,
    name,
    amount: 50000,
    date: "2026-12-10",
    wallet: "Cash",
    createdAt: 2,
    payments: [],
  });
  const over = {
    plan: {
      ...base.plan!,
      utang: [owes("a", "borrowed", "Ana"), owes("b", "lent", "Ben Cruz")],
    },
  };
  it.each([
    ["paid Ana back 200", "a"],
    ["bayad utang kay Ana 200", "a"],
    ["paid utang to ana 200", "a"],
    ["Ben paid me back 200", "b"],
    ["Ben paid back 200", "b"],
    ["nagbayad si Ben 200", "b"],
    ["binayaran ako ni Ben 200", "b"],
  ])("knows which utang is being paid: %s", (text, id) =>
    expect(read(text, over)).toMatchObject({
      kind: "payback",
      utang: { id },
      start: { amount: 20000, date: today },
    }),
  );
  it("asks when a payment or money could be for an utang", () => {
    expect(read("paid Ana 200", over)).toMatchObject({
      kind: "payback",
      utang: { id: "a" },
      instead: { amount: 20000, note: "Ana" },
    });
    expect(read("got 200 from Ben", over)).toMatchObject({
      kind: "payback",
      utang: { id: "b" },
      instead: "income",
    });
    expect(read("paid Ana 200")).toMatchObject({ kind: "log" });
    expect(read("gift for Ana 200", over)).toMatchObject({ kind: "log" });
  });
  it("asks when someone who owes money paid", () =>
    expect(read("Ben paid 200", over)).toMatchObject({
      kind: "payback",
      utang: { id: "b" },
      instead: { amount: 20000 },
    }));
  it("takes the oldest of several with the same person", () => {
    const again = { ...owes("a2", "borrowed", "Ana"), createdAt: 9 };
    const plan = {
      ...base.plan!,
      utang: [again, owes("a", "borrowed", "Ana")],
    };
    expect(read("paid Ana 200", { plan })).toMatchObject({
      kind: "payback",
      utang: { id: "a" },
    });
  });
  it.each([
    "lunch 65, paid Ana 200",
    "paid Carl back 200",
    "lent Ana 200 and lunch 65",
    "lent Ana 200 300",
    "lent Ana 0",
    "lend Ana 200 tomorrow",
  ])("never guesses: %s", (text) =>
    expect(read(text, over)).toMatchObject({ kind: "unclear" }),
  );
  it.each(["how much do I owe?", "who owes me", "magkano utang ko"])(
    "answers what is owed: %s",
    (text) => expect(read(text, over)).toEqual({ kind: "owed" }),
  );
  it("still answers a question about lending", () =>
    expect(read("can I lend Ana 200?")).toMatchObject({ kind: "ask" }));
});
