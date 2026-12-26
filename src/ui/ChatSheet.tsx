import { motion } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { canAfford } from "../core/afford";
import { computeBudget, overspend, type Budget } from "../core/budget";
import {
  afterLogging,
  findHeld,
  readMessage,
  spentReply,
  statusReply,
  type PaymentStart,
  type Reply,
  type UtangStart,
} from "../core/chat";
import { formatDay } from "../core/dates";
import { quickPicks } from "../core/insights";
import { affordSays, catSays } from "../core/message";
import { formatMoney } from "../core/money";
import type {
  AppData,
  Expense,
  ExpenseFields,
  Reserve,
  Utang,
} from "../core/types";
import { owedOn, owedReply } from "../core/utang";
import { addExpenses, getSnapshot } from "../db";
import type { Mood } from "./catArt";
import { CATEGORY_STYLE } from "./categories";
import { KeypadIcon, MicIcon, SendIcon, StopIcon } from "./icons";
import { Mascot } from "./Mascot";
import { PopIcon } from "./PopIcon";
import { SheetHeader } from "./Sheet";
import { useKeyboard } from "./useKeyboard";
import { useReaction } from "./useReaction";
import { useSpeech, type SpeechProblem } from "./useSpeech";

type Said =
  | { from: "me"; text: string }
  | {
      from: "yuki";
      reply: Reply;
      title?: string;
      logged?: Expense[];
      /** Something asked about that can be logged with one tap. */
      offer?: ExpenseFields;
      held?: { held: Reserve; expense: ExpenseFields };
      /** Opened in its form to be checked, never saved from here. */
      utang?: UtangStart;
      payback?: {
        id: string;
        start: PaymentStart;
        instead?: ExpenseFields | "income";
      };
      open?: "income" | "move" | "day";
      /** How Yuki takes it, when that is not simply how the budget is doing. */
      mood?: Mood;
    };
const SPEECH_HELP: Record<SpeechProblem, string> = {
  silent: "I didn't hear anything. Tap the microphone and try again.",
  blocked:
    "I can't use the microphone. Allow it in your phone's settings, or tap the microphone on your keyboard.",
  unavailable:
    "Voice typing isn't available here. Tap the message box, then the microphone on your keyboard.",
};
export type ChatMessage = Said & { id: string };

interface Props {
  data: AppData;
  today: string;
  /** Just opened, and not back from a form. */
  opened: boolean;
  /** Kept by the app, so the conversation is still there after closing the sheet or editing an expense. */
  messages: ChatMessage[];
  onMessages: (change: (messages: ChatMessage[]) => ChatMessage[]) => void;
  onEdit: (expense: Expense) => void;
  onPay: (held: Reserve, expense: ExpenseFields) => void;
  onNewUtang: (start: UtangStart, message: string) => void;
  onPayUtang: (id: string, start: PaymentStart, message: string) => void;
  onAddMoney: () => void;
  onMove: () => void;
  onChooseDay: () => void;
  onKeypad: () => void;
}

/** Yuki's words then ask how long the money should last, so the answer needs a button. */
const asksForDay = (budget: Budget) =>
  budget.status === "no-date" && !overspend(budget) ? "day" : undefined;

/** Less than this above the keyboard is a very small phone. */
const SHORT = 340;

/** How Yuki takes a price that was asked about. */
const TAKES = { yes: "love", stretch: "alert", no: "worried" } as const;

/** Keeps the message box focused when a button is tapped, so the keyboard does not close and reopen. */
const keepKeyboard = (event: MouseEvent) => event.preventDefault();

export function ChatForm({
  data,
  today,
  opened,
  messages,
  onMessages,
  onEdit,
  onPay,
  onNewUtang,
  onPayUtang,
  onAddMoney,
  onMove,
  onChooseDay,
  onKeypad,
}: Props) {
  const [draft, setDraft] = useState("");
  // Entries can only be deleted from the edit form, which replaces this one. So anything missing on arrival is gone.
  const [earlier] = useState(
    () =>
      new Set(
        messages.flatMap((m) =>
          m.from === "yuki" ? (m.logged ?? []).map((e) => e.id) : [],
        ),
      ),
  );
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const keyboard = useKeyboard();
  const room = keyboard?.height;
  const budget = computeBudget(data, today);
  const over = overspend(budget);
  const picks = quickPicks(data.expenses, today, 2);

  // Moves only the list. scrollIntoView would move the page behind the keyboard too.
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, room]);

  const { reaction, react, settle } = useReaction(opened ? "wave" : undefined);
  const say = (said: Said) => {
    if (said.from === "yuki") react(said.mood);
    onMessages((list) => [...list, { ...said, id: crypto.randomUUID() }]);
  };
  // What was heard waits in the box, so a wrong number can be fixed before it is logged.
  const speech = useSpeech(setDraft, (problem) =>
    say({
      from: "yuki",
      mood: "think",
      reply: { text: SPEECH_HELP[problem] },
    }),
  );
  const used = (id: string) =>
    onMessages((list) =>
      list.map((m) =>
        m.id === id && m.from === "yuki"
          ? { ...m, offer: undefined, held: undefined, payback: undefined }
          : m,
      ),
    );

  /** One message at a time, so a double tap can never log twice. True when it worked. */
  const run = async (
    text: string,
    work: () => Promise<Said>,
  ): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    say({ from: "me", text });
    try {
      say(await work());
      return true;
    } catch (error) {
      console.error(error);
      say({
        from: "yuki",
        mood: "worried",
        reply: {
          text: "That was not saved. Your phone may be out of storage. Try again.",
          bad: true,
        },
      });
      return false;
    } finally {
      busy.current = false;
    }
  };

  const log = async (expenses: ExpenseFields[]): Promise<Said> => {
    const logged = await addExpenses(expenses);
    const after = computeBudget(await getSnapshot(), today);
    const reply = afterLogging(after, logged.length);
    return {
      from: "yuki",
      logged,
      open: asksForDay(after),
      mood: reply.bad ? "worried" : "happy",
      reply,
    };
  };
  const askHeld = (held: Reserve, expense: ExpenseFields): Said => ({
    from: "yuki",
    held: { held, expense },
    reply: {
      text: `You already set money aside for ${held.name}. Pay it from there so it isn't counted twice.`,
    },
  });

  const answer = async (text: string): Promise<Said> => {
    const now = await getSnapshot();
    const reading = readMessage(text, now, today);
    switch (reading.kind) {
      case "log":
        return log(reading.expenses);
      case "held":
        return askHeld(reading.held, reading.expense);
      case "left":
        return {
          from: "yuki",
          open: reading.wallet
            ? undefined
            : asksForDay(computeBudget(now, today)),
          reply: statusReply(now, today, reading.wallet),
        };
      case "spent":
        return {
          from: "yuki",
          reply: spentReply(now.expenses, today, reading),
        };
      case "income":
        return {
          from: "yuki",
          open: "income",
          reply: {
            text: "That sounds like money you got, so I didn't log it as spending. Add it here.",
          },
        };
      case "utang": {
        const { kind, name, amount } = reading.start;
        const who = name || "someone";
        return {
          from: "yuki",
          utang: reading.start,
          reply: {
            text: `${kind === "borrowed" ? `You borrowed ${formatMoney(amount)} from ${who}` : `You lent ${who} ${formatMoney(amount)}`}. That isn't spending, so check it and I'll keep it as utang.`,
          },
        };
      }
      case "payback": {
        const { utang, start, instead } = reading;
        return {
          from: "yuki",
          payback: { id: utang.id, start, instead },
          reply: {
            text: `Is this ${formatMoney(start.amount)} for the ${formatMoney(owedOn(utang))} ${utang.kind === "borrowed" ? `you owe ${utang.name}` : `${utang.name} owes you`}?`,
          },
        };
      }
      case "owed":
        return { from: "yuki", reply: owedReply(now.plan) };
      case "move":
        return {
          from: "yuki",
          open: "move",
          reply: {
            text: "Moving money between wallets isn't spending, so I didn't log it. Move it here.",
          },
        };
      case "length":
        return computeBudget(now, today).status === "no-date"
          ? {
              from: "yuki",
              open: "day",
              reply: {
                text: "I can't set that from here. Choose how long your money should last below.",
              },
            }
          : {
              from: "yuki",
              reply: {
                text: "That's a length of time, so I didn't log it. To change how long your money should last, go to the Money tab.",
              },
            };
      case "unclear":
        return {
          from: "yuki",
          mood: "think",
          reply: { text: reading.text },
        };
      case "ask": {
        const current = computeBudget(now, today);
        if (current.status === "no-money")
          return {
            from: "yuki",
            open: "income",
            reply: { text: "Add your money first, then ask me again." },
          };
        if (current.status === "no-date")
          return {
            from: "yuki",
            open: "day",
            reply: {
              text: "First choose how long your money should last, then ask me again.",
            },
          };
        const verdict = canAfford(current, reading.expense.amount);
        const { title, text: why } = affordSays(verdict);
        return {
          from: "yuki",
          title,
          mood: TAKES[verdict.kind],
          reply: { text: why, bad: verdict.kind === "no" },
          offer: verdict.kind === "no" ? undefined : reading.expense,
        };
      }
    }
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy.current) return;
    speech.stop();
    setDraft("");
    if (!(await run(text, () => answer(text)))) setDraft(text);
  };
  const buy = (id: string, expense: ExpenseFields) =>
    run("I bought it", async () => {
      const held = findHeld(await getSnapshot(), expense);
      const said = held ? askHeld(held, expense) : await log([expense]);
      used(id);
      return said;
    });
  const logAnyway = (id: string, expense: ExpenseFields) =>
    run("Just log it", async () => {
      const said = await log([expense]);
      used(id);
      return said;
    });

  const isHeld = (id: string) =>
    [...(data.plan?.setAside ?? []), ...(data.plan?.goals ?? [])].some(
      (r) => r.id === id,
    );

  const openUtang = (id: string): Utang | undefined =>
    data.plan?.utang?.find((u) => u.id === id && owedOn(u) > 0);

  // The microphone comes first, then what Yuki has to say, then what is being typed.
  const { listening } = speech;
  const typing = !listening && !reaction && draft.trim() !== "";
  const mood: Mood =
    listening || typing ? "listen" : (reaction?.mood ?? catSays(budget).mood);
  // The messages need the room more on a very short screen.
  const size = !keyboard ? "w-26" : keyboard.height < SHORT ? "w-9" : "w-16";

  return (
    <div
      className={`flex flex-col ${keyboard ? "h-full" : "h-[calc(92dvh-env(safe-area-inset-bottom)-32px)]"}`}
    >
      <SheetHeader title="Tell Yuki" />
      {/* One line while typing, to leave room for the messages. */}
      <div
        className={`flex shrink-0 items-center gap-3 bg-well px-3 ${keyboard ? "mt-1 rounded-2xl py-1" : "mt-3 rounded-[22px] py-2"}`}
      >
        <Mascot
          mood={mood}
          talking={!listening && reaction?.talking}
          typing={typing}
          className={`yk-on-card shrink-0 transition-[width] duration-200 [&_svg]:block [&_svg]:overflow-visible ${size}`}
        />
        <div
          className={`min-w-0 ${keyboard ? "flex flex-1 flex-wrap items-baseline justify-between gap-x-3" : ""}`}
        >
          <p className="text-sm text-soft">
            {over
              ? {
                  money: "Over the money you got by",
                  held: "Into money you set aside by",
                  today: "Over today's limit by",
                }[over.kind]
              : budget.status === "active"
                ? "Safe to spend today"
                : "Money you have"}
          </p>
          <p
            data-testid="chat-number"
            className={`font-display leading-tight font-bold break-words ${keyboard ? "text-lg" : "text-2xl"} ${over ? "text-bad" : ""}`}
          >
            {formatMoney(
              over
                ? over.amount
                : budget.status === "active"
                  ? budget.safeToday
                  : budget.status === "no-date"
                    ? budget.moneyLeft
                    : 0,
            )}
          </p>
        </div>
      </div>

      <div
        ref={list}
        role="log"
        aria-label="Chat with Yuki"
        className="relative -mx-5 mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-5 py-3"
      >
        <Bubble>
          Tell me what you spent, like “jeep 26” or “coffee 45 gcash”. You can
          also ask if you can buy something.
        </Bubble>
        {messages.map((m) => {
          if (m.from === "me")
            return (
              <p
                key={m.id}
                className="ml-auto w-fit max-w-[85%] rounded-[20px] rounded-br-md bg-collar px-4 py-2 font-semibold break-words text-collar-ink"
              >
                {m.text}
              </p>
            );
          const { offer, held, utang, payback } = m;
          const paying = payback && openUtang(payback.id);
          const instead = payback?.instead;
          return (
            <Bubble key={m.id}>
              {m.logged?.map((saved) => {
                const live = data.expenses.find((e) => e.id === saved.id);
                return (
                  <Logged
                    key={saved.id}
                    expense={live ?? saved}
                    today={today}
                    gone={!live && earlier.has(saved.id)}
                    onEdit={onEdit}
                  />
                );
              })}
              {m.title && (
                <p
                  className={`font-display text-lg leading-tight font-bold ${m.reply.bad ? "text-bad" : ""}`}
                >
                  {m.title}
                </p>
              )}
              <p
                className={
                  m.reply.bad && !m.title ? "font-semibold text-bad" : ""
                }
              >
                {m.reply.text}
              </p>
              {offer && (
                <Action onClick={() => void buy(m.id, offer)}>
                  I bought it, log {formatMoney(offer.amount)}
                </Action>
              )}
              {held && isHeld(held.held.id) && (
                <>
                  <Action onClick={() => onPay(held.held, held.expense)}>
                    Pay {held.held.name}
                  </Action>
                  <Action onClick={() => void logAnyway(m.id, held.expense)}>
                    No, just log it
                  </Action>
                </>
              )}
              {utang && (
                <Action onClick={() => onNewUtang(utang, m.id)}>
                  Check and add utang
                </Action>
              )}
              {payback && paying && (
                <Action
                  onClick={() => onPayUtang(payback.id, payback.start, m.id)}
                >
                  {paying.kind === "borrowed"
                    ? `Yes, pay back ${paying.name}`
                    : `Yes, ${paying.name} paid me`}
                </Action>
              )}
              {instead === "income" && (
                <Action onClick={onAddMoney}>No, add it as money</Action>
              )}
              {instead && instead !== "income" && (
                <Action onClick={() => void logAnyway(m.id, instead)}>
                  No, just log it
                </Action>
              )}
              {m.open === "income" && (
                <Action onClick={onAddMoney}>Add money</Action>
              )}
              {/* Once a day is set there is nothing left to choose. */}
              {m.open === "day" && budget.status === "no-date" && (
                <Action onClick={onChooseDay}>Choose the day</Action>
              )}
              {m.open === "move" && (
                <Action onClick={onMove}>Move money</Action>
              )}
            </Bubble>
          );
        })}
      </div>

      <div
        onMouseDown={keepKeyboard}
        className="-mx-5 flex shrink-0 gap-2 overflow-x-auto px-5 pb-2"
      >
        {picks.map((pick) => (
          <Chip
            key={`${pick.category}${pick.amount}${pick.note}`}
            onClick={() =>
              void run(
                `${pick.note || pick.category} ${formatMoney(pick.amount)}`,
                () => log([{ ...pick, date: today }]),
              )
            }
          >
            {pick.note || pick.category} {formatMoney(pick.amount)}
          </Chip>
        ))}
        <Chip
          onClick={() => {
            settle();
            setDraft("can I buy ");
            input.current?.focus();
          }}
        >
          Can I buy…
        </Chip>
        <Chip
          onClick={() =>
            void run("How much is left?", () => answer("how much is left?"))
          }
        >
          How much is left?
        </Chip>
      </div>
      <form
        onSubmit={(event) => void send(event)}
        className="flex shrink-0 items-center gap-2"
      >
        <button
          type="button"
          aria-label="Use the keypad"
          onClick={onKeypad}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-well"
        >
          <KeypadIcon size={22} />
        </button>
        <input
          ref={input}
          id="tell-yuki"
          aria-label="Message to Yuki"
          placeholder={speech.listening ? "Listening…" : "What did you spend?"}
          value={draft}
          maxLength={160}
          autoComplete="off"
          enterKeyHint="send"
          onChange={(e) => {
            settle();
            setDraft(e.target.value);
          }}
          className="field min-w-0 flex-1"
        />
        {speech.listening ? (
          <button
            type="button"
            aria-label="Stop listening"
            onClick={speech.stop}
            className="relative grid size-12 shrink-0 place-items-center rounded-full bg-bad text-page"
          >
            <span
              aria-hidden
              className="absolute inset-0 animate-ping rounded-full bg-bad opacity-30"
            />
            <StopIcon size={18} className="relative" />
          </button>
        ) : speech.supported && !draft.trim() ? (
          <motion.button
            key="speak"
            whileTap={{ scale: 0.9 }}
            type="button"
            aria-label="Speak"
            onClick={speech.start}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-collar text-collar-ink"
          >
            <MicIcon size={23} />
          </motion.button>
        ) : (
          <motion.button
            key="send"
            whileTap={{ scale: 0.9 }}
            type="submit"
            aria-label="Send"
            onMouseDown={keepKeyboard}
            disabled={!draft.trim()}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-collar text-collar-ink disabled:opacity-45"
          >
            <SendIcon size={24} />
          </motion.button>
        )}
      </form>
    </div>
  );
}

const Bubble = ({ children }: { children: ReactNode }) => (
  <div className="w-fit max-w-[88%] space-y-2 rounded-[20px] rounded-bl-md bg-well px-4 py-2.5 break-words">
    {children}
  </div>
);

const Action = ({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="block min-h-11 w-full rounded-2xl bg-card px-4 py-2 font-bold text-accent"
  >
    {children}
  </button>
);

const Chip = ({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="h-11 max-w-60 shrink-0 truncate rounded-full border border-line px-4 font-semibold text-accent"
  >
    {children}
  </button>
);

function Logged({
  expense,
  today,
  gone,
  onEdit,
}: {
  expense: Expense;
  today: string;
  gone: boolean;
  onEdit: (expense: Expense) => void;
}) {
  const { icon } = CATEGORY_STYLE[expense.category];
  return (
    <button
      type="button"
      disabled={gone}
      onClick={() => onEdit(expense)}
      className="-mx-2 flex w-[calc(100%+1rem)] min-w-56 items-center gap-3 rounded-2xl bg-card p-2 pr-3 text-left disabled:opacity-60"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tile text-white">
        <PopIcon icon={icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block truncate font-semibold ${gone ? "line-through" : ""}`}
        >
          {expense.note || expense.category}
        </span>
        <span className="block text-sm text-soft">
          {gone
            ? "Deleted"
            : expense.note
              ? `${expense.category}, ${expense.wallet}`
              : expense.wallet}
        </span>
        {!gone && expense.date !== today && (
          <span className="block text-sm font-semibold text-accent">
            {formatDay(expense.date, "short")}
          </span>
        )}
      </span>
      <span
        className={`font-display text-lg font-bold ${gone ? "line-through" : ""}`}
      >
        {formatMoney(expense.amount)}
      </span>
      {!gone && <span className="sr-only">Edit</span>}
    </button>
  );
}
