import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import {
  highestBadge,
  outfitToWear,
  streakBadges,
  type Outfit,
} from "./core/badges";
import { firstDay } from "./core/budget";
import { streak } from "./core/insights";
import type { PaymentStart, UtangStart } from "./core/chat";
import type {
  Expense,
  ExpenseFields,
  Goal,
  Income,
  Reserve,
  Wallet as WalletName,
} from "./core/types";
import { getSnapshot } from "./db";
import { ChatForm, type ChatMessage } from "./ui/ChatSheet";
import { Dashboard } from "./ui/Dashboard";
import { DueForm } from "./ui/DueSheet";
import { ExpenseForm } from "./ui/ExpenseSheet";
import { GoalForm, NewGoalForm } from "./ui/Goals";
import { History } from "./ui/History";
import { IncomeForm } from "./ui/IncomeSheet";
import { MoneyScreen } from "./ui/MoneyScreen";
import { NicknameScreen } from "./ui/Nickname";
import { appReady } from "./ui/opening";
import {
  loadOutfitChoice,
  noteWorn,
  OutfitContext,
  saveOutfitChoice,
} from "./ui/outfit";
import type { MoneySection } from "./ui/QuickActions";
import { Settings } from "./ui/Settings";
import { Sheet } from "./ui/Sheet";
import { TabBar, TABS, type Tab } from "./ui/TabBar";
import { Today } from "./ui/Today";
import { TopBar } from "./ui/TopBar";
import { Tour } from "./ui/Tour";
import { markTourSeen, tourSeen } from "./ui/tourSeen";
import { NewUtangForm, UtangForm } from "./ui/Utang";
import { BalanceForm, TransferForm } from "./ui/WalletSheets";
import { useToday } from "./ui/useToday";

type Form =
  | {
      kind: "expense";
      expense?: Expense;
      bill?: Reserve;
      start?: ExpenseFields;
      fromChat?: boolean;
    }
  | { kind: "chat"; opened?: boolean }
  | { kind: "income"; income?: Income; waiting?: Reserve }
  | { kind: "wallet"; wallet: WalletName }
  | { kind: "transfer" }
  | { kind: "goal"; id?: string }
  | { kind: "due"; id: string }
  /** `message` is the chat message that opened the form. */
  | {
      kind: "newUtang";
      start: Pick<UtangStart, "kind"> & Partial<UtangStart>;
      message?: string;
    }
  | { kind: "utang"; id: string; start?: PaymentStart; message?: string };

export function App() {
  const data = useLiveQuery(getSnapshot);
  const loaded = data !== undefined;
  useEffect(() => {
    if (loaded) appReady();
  }, [loaded]);
  const today = useToday();
  const [tab, setTab] = useState<Tab>("today");
  // Pages slide the same way as the highlight in the bar. Empty until the first switch, so opening the app stays still.
  const [slide, setSlide] = useState("");
  // The form outlives `open` so it can stay visible while the sheet slides away.
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>({ kind: "expense" });
  const [settings, setSettings] = useState(false);
  const [atBadges, setAtBadges] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  // Null until the tour is opened or closed by hand; before that, only a new user sees it.
  const [tour, setTour] = useState<boolean | null>(null);
  const [seen] = useState(tourSeen);
  const [choice, setChoice] = useState(loadOutfitChoice);
  const expenses = data?.expenses;
  const { best, badges } = useMemo(
    () => streakBadges(expenses ?? [], today),
    [expenses, today],
  );
  const days = useMemo(() => streak(expenses ?? [], today), [expenses, today]);
  const wearing = outfitToWear(badges, choice);

  useEffect(() => {
    void navigator.storage?.persist?.().catch(() => {});
  }, []);

  useEffect(() => {
    if (expenses) noteWorn(wearing);
  }, [expenses, wearing]);

  const wear = (outfit: Outfit) => {
    const next = { outfit, highest: highestBadge(badges)?.days ?? 0 };
    saveOutfitChoice(next);
    setChoice(next);
  };
  const go = (next: Tab) => {
    if (next !== tab) {
      const place = (id: Tab) => TABS.findIndex((t) => t.id === id);
      setSlide(
        place(next) > place(tab)
          ? "animate-page-in [--from:32px]"
          : "animate-page-in [--from:-32px]",
      );
    }
    setTab(next);
    window.scrollTo(0, 0);
  };
  const openSettings = (badgesFirst: boolean) => {
    setAtBadges(badgesFirst);
    setSettings(true);
  };
  const show = (next: Form) => {
    setForm(next);
    setOpen(true);
  };
  const edit = (expense: Expense) => show({ kind: "expense", expense });
  const addMoney = () => show({ kind: "income" });
  const pay = (bill: Reserve) => show({ kind: "expense", bill });
  const seeSection = (section: MoneySection) => {
    go("money");
    // The tab is hidden until the next drawing, so there is nothing to scroll to before that.
    requestAnimationFrame(() =>
      document.getElementById(section)?.scrollIntoView(),
    );
  };
  const close = () => setOpen(false);
  const backToChat = () => show({ kind: "chat" });
  /** Back to the chat when that is where the form came from, with its buttons gone so it cannot be saved twice. */
  const utangSaved = (message?: string) => () => {
    if (!message) return close();
    setChat((list) =>
      list.map((m) =>
        m.id === message && m.from === "yuki"
          ? {
              ...m,
              utang: undefined,
              payback: undefined,
              reply: { text: "Done. You can see your utang in the Money tab." },
            }
          : m,
      ),
    );
    backToChat();
  };
  const endTour = () => {
    markTourSeen();
    setTour(false);
  };

  if (!data) return null;
  if (!data.nickname) return <NicknameScreen />;
  const isNew =
    !seen &&
    !data.plan &&
    data.incomes.length === 0 &&
    data.expenses.length === 0;
  // Money comes first: with none added yet there is nothing to log against.
  const canChat = firstDay(data) !== null;
  const goal =
    form.kind === "goal" && data.plan?.goals?.find((g) => g.id === form.id);
  const dueBill =
    form.kind === "due" && data.plan?.setAside.find((b) => b.id === form.id);
  const utang =
    form.kind === "utang" && data.plan?.utang?.find((u) => u.id === form.id);
  return (
    <OutfitContext value={wearing}>
      <div
        className={`mx-auto min-h-dvh max-w-md pt-[calc(env(safe-area-inset-top)+20px)] ${canChat ? "pb-[calc(env(safe-area-inset-bottom)+164px)]" : "pb-[calc(env(safe-area-inset-bottom)+108px)]"}`}
      >
        <TopBar
          streak={tab === "today" ? days : 0}
          onStreak={() => openSettings(true)}
          onSettings={() => openSettings(false)}
        />
        <main className="relative overflow-x-clip">
          {tab !== "money" && (
            <div key={tab} data-page className={slide}>
              {tab === "today" && (
                <Today
                  data={data}
                  today={today}
                  onEdit={edit}
                  onAddMoney={addMoney}
                  onPay={pay}
                  onSection={seeSection}
                  onMove={() => show({ kind: "transfer" })}
                  onBreakdown={() => go("dashboard")}
                  badges={badges}
                  onBadges={() => openSettings(true)}
                />
              )}
              {tab === "dashboard" && (
                <Dashboard
                  data={data}
                  today={today}
                  onWallet={(wallet) => show({ kind: "wallet", wallet })}
                />
              )}
              {tab === "history" && (
                <History data={data} today={today} onEdit={edit} />
              )}
            </div>
          )}
          {/* Stays mounted so half-typed entries survive switching tabs. */}
          <div hidden={tab !== "money"} data-page className={slide}>
            <MoneyScreen
              shown={tab === "money"}
              data={data}
              today={today}
              onAddMoney={addMoney}
              onEditMoney={(income) => show({ kind: "income", income })}
              onArrived={(waiting) => show({ kind: "income", waiting })}
              onWallet={(wallet) => show({ kind: "wallet", wallet })}
              onTransfer={() => show({ kind: "transfer" })}
              onGoal={(goal?: Goal) => show({ kind: "goal", id: goal?.id })}
              onPay={pay}
              onDue={({ id }) => show({ kind: "due", id })}
              onNewUtang={(kind) => show({ kind: "newUtang", start: { kind } })}
              onUtang={({ id }) => show({ kind: "utang", id })}
            />
          </div>
        </main>

        <TabBar
          tab={tab}
          onTab={go}
          onAdd={() => show({ kind: "expense" })}
          onChat={
            canChat ? () => show({ kind: "chat", opened: true }) : undefined
          }
        />

        <Sheet open={open} onClose={close} aboveKeyboard={form.kind === "chat"}>
          {form.kind === "expense" && (
            <ExpenseForm
              expense={form.expense}
              bill={form.bill}
              start={form.start}
              data={data}
              today={today}
              onClose={form.fromChat ? backToChat : close}
            />
          )}
          {form.kind === "chat" && (
            <ChatForm
              data={data}
              today={today}
              opened={form.opened ?? false}
              messages={chat}
              onMessages={setChat}
              onEdit={(expense) =>
                show({ kind: "expense", expense, fromChat: true })
              }
              onPay={(bill, start) =>
                show({ kind: "expense", bill, start, fromChat: true })
              }
              onNewUtang={(start, message) =>
                show({ kind: "newUtang", start, message })
              }
              onPayUtang={(id, start, message) =>
                show({ kind: "utang", id, start, message })
              }
              onAddMoney={addMoney}
              onMove={() => show({ kind: "transfer" })}
              onChooseDay={() => {
                go("today");
                close();
              }}
              onKeypad={() => show({ kind: "expense" })}
            />
          )}
          {form.kind === "income" && (
            <IncomeForm
              income={form.income}
              waiting={form.waiting}
              data={data}
              today={today}
              onClose={close}
            />
          )}
          {form.kind === "wallet" && (
            <BalanceForm
              wallet={form.wallet}
              data={data}
              today={today}
              onClose={close}
            />
          )}
          {form.kind === "goal" && !form.id && <NewGoalForm onClose={close} />}
          {goal && (
            <GoalForm goal={goal} data={data} today={today} onClose={close} />
          )}
          {dueBill && <DueForm bill={dueBill} onClose={close} />}
          {form.kind === "newUtang" && (
            <NewUtangForm
              start={form.start}
              data={data}
              today={today}
              onSaved={utangSaved(form.message)}
            />
          )}
          {form.kind === "utang" && utang && (
            <UtangForm
              utang={utang}
              start={form.start}
              today={today}
              onSaved={utangSaved(form.message)}
            />
          )}
          {form.kind === "transfer" && (
            <TransferForm data={data} today={today} onClose={close} />
          )}
        </Sheet>
        <Settings
          open={settings}
          atBadges={atBadges}
          data={data}
          today={today}
          badges={badges}
          bestStreak={best}
          onWear={wear}
          onClose={() => setSettings(false)}
          onTour={() => {
            setSettings(false);
            setTour(true);
          }}
        />
        <Tour
          open={tour ?? isNew}
          onClose={endTour}
          onStart={() => {
            endTour();
            addMoney();
          }}
        />
      </div>
    </OutfitContext>
  );
}
