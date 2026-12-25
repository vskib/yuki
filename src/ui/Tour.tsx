import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { WALLETS } from "../core/types";
import { CATEGORY_STYLE } from "./categories";
import type { Mood } from "./catArt";
import {
  AddIcon,
  BackupIcon,
  BillIcon,
  BusIcon,
  CashIcon,
  CheckIcon,
  DashboardIcon,
  FoodIcon,
  GoalIcon,
  HistoryIcon,
  HomeIcon,
  PhoneIcon,
  ShieldIcon,
  WalletIcon,
  type Icon,
} from "./icons";
import { Mascot } from "./Mascot";
import { PopIcon } from "./PopIcon";
import { WalletBadge } from "./wallets";

interface Step {
  mood: Mood;
  title: string;
  text: string;
  Demo: () => ReactNode;
}

const STEPS: Step[] = [
  {
    mood: "wave",
    title: "Let me show you around",
    text: "I'll help you make your money last. This takes less than a minute.",
    Demo: TabsDemo,
  },
  {
    mood: "happy",
    title: "Add money when you get it",
    text: "Any amount, any day. Just choose the wallet it went into.",
    Demo: MoneyDemo,
  },
  {
    mood: "think",
    title: "I do the math",
    text: "Choose how long your money should last, and I'll split it across those days. Anything you don't spend carries over.",
    Demo: DailyDemo,
  },
  {
    mood: "happy",
    title: "Tap plus when you spend",
    text: "Log it right away and I'll tell you what's still safe to spend today.",
    Demo: SpendDemo,
  },
  {
    mood: "love",
    title: "Plan ahead",
    text: "Set money aside for bills and goals, and I'll keep it out of your daily amount.",
    Demo: PlanDemo,
  },
  {
    mood: "cool",
    title: "Your records stay with you",
    text: "They're saved only on this phone, so back them up often. I'll remind you.",
    Demo: SafeDemo,
  },
];

const pop = (delay: number) => ({
  initial: { scale: 0, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: { type: "spring" as const, stiffness: 420, damping: 17, delay },
});
const slide = (delay: number) => ({
  initial: { x: 60, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  transition: { type: "spring" as const, stiffness: 320, damping: 24, delay },
});

interface Props {
  open: boolean;
  onClose: () => void;
  /** Closes the tour and opens the add-money form. */
  onStart: () => void;
}

export function Tour({ open, onClose, onStart }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-0 z-50 overflow-y-auto bg-page outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
        >
          <Pages onClose={onClose} onStart={onStart} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Pages({ onClose, onStart }: Omit<Props, "open">) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const { mood, title, text, Demo } = STEPS[step]!;
  const last = step === STEPS.length - 1;

  const go = (change: 1 | -1) => {
    const next = step + change;
    if (next < 0 || next >= STEPS.length) return;
    setDirection(change);
    setStep(next);
  };

  return (
    <motion.div
      onPanEnd={(_, { offset }) => {
        if (
          Math.abs(offset.x) > 60 &&
          Math.abs(offset.x) > Math.abs(offset.y) * 1.5
        )
          go(offset.x < 0 ? 1 : -1);
      }}
      className="mx-auto flex min-h-dvh max-w-md touch-pan-y flex-col pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+16px)]"
    >
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <p className="px-1 text-sm font-semibold text-soft">
          {step + 1} of {STEPS.length}
        </p>
        {!last && (
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-full px-4 font-bold text-accent"
          >
            Skip
          </button>
        )}
      </div>

      <div className="relative flex h-44 shrink-0 items-end justify-center">
        <div className="absolute inset-x-0 bottom-0 h-28 bg-collar" />
        {/* Hops each time the page changes. */}
        <motion.div
          key={step}
          initial={{ y: 0, rotate: 0 }}
          animate={
            step === 0
              ? { y: [160, -18, 0] }
              : { y: [0, -26, 0], rotate: [0, 6 * direction, 0] }
          }
          transition={{ duration: step === 0 ? 0.7 : 0.45, ease: "easeOut" }}
          className="relative"
        >
          <Mascot
            mood={mood}
            className={`[&_svg]:block [&_svg]:overflow-visible mb-1 w-40`}
          />
        </motion.div>
      </div>

      <div className="relative flex-1 overflow-x-clip px-4">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 70, opacity: 0 }),
              shown: { x: 0, opacity: 1 },
              leave: (d: number) => ({
                x: d * -70,
                opacity: 0,
                transition: { duration: 0.13 },
              }),
            }}
            initial="enter"
            animate="shown"
            exit="leave"
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            <div className="relative mt-5 rounded-[26px] bg-card px-5 py-4 text-center shadow-soft">
              <span
                aria-hidden
                className="absolute -top-1.5 left-1/2 size-4 -translate-x-1/2 rotate-45 rounded-[3px] bg-card"
              />
              <div aria-live="polite">
                <Dialog.Title className="text-2xl leading-tight font-bold">
                  {title}
                </Dialog.Title>
                <Dialog.Description className="mt-1.5 leading-snug text-soft">
                  {text}
                </Dialog.Description>
              </div>
            </div>
            <div
              aria-hidden
              className="mt-4 flex min-h-52 items-center justify-center"
            >
              <div className="w-full">
                <Demo />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="shrink-0 px-4 pt-3">
        <div aria-hidden className="mb-4 flex justify-center gap-1.5">
          {STEPS.map(({ title }, i) => (
            <motion.span
              key={title}
              animate={{ width: i === step ? 26 : 8 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className={`h-2 rounded-full ${i === step ? "bg-collar" : "bg-line"}`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => go(-1)}
              className="h-14 rounded-full bg-tint px-6 font-display text-lg font-bold text-accent"
            >
              Back
            </button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => (last ? onStart() : go(1))}
            className="h-14 flex-1 rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
          >
            {last ? "Add my money" : step === 0 ? "Show me" : "Next"}
          </motion.button>
        </div>
        {last && (
          <button
            type="button"
            onClick={onClose}
            className="mt-1 h-11 w-full font-bold text-accent"
          >
            I'll look around first
          </button>
        )}
      </div>
    </motion.div>
  );
}

/** Counts up as each moment (in milliseconds) passes. */
function useMoments(times: number[]): number {
  const [passed, setPassed] = useState(0);
  const schedule = useRef(times);
  useEffect(() => {
    const timers = schedule.current.map((time, i) =>
      setTimeout(() => setPassed(i + 1), time),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  return passed;
}

function Amount({ children }: { children: string }) {
  return (
    <motion.p
      key={children}
      initial={{ scale: 0.8 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 13 }}
      className="font-display text-4xl font-bold"
    >
      {children}
    </motion.p>
  );
}

function Tile({ icon, color }: { icon: Icon; color?: string }) {
  return (
    <span
      className={`grid size-10 shrink-0 place-items-center rounded-2xl ${color ? "text-white" : "bg-tint text-accent"}`}
      style={color ? { background: color } : undefined}
    >
      <PopIcon icon={icon} size={20} delay={0.2} />
    </span>
  );
}

function TabsDemo() {
  const tabs: [Icon, string, string][] = [
    [HomeIcon, "Today", "What you can spend"],
    [DashboardIcon, "Dashboard", "Where it all goes"],
    [HistoryIcon, "History", "Everything you logged"],
    [WalletIcon, "Money", "Wallets, bills, goals"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {tabs.map(([icon, name, what], i) => (
        <motion.div
          key={name}
          {...pop(0.35 + i * 0.13)}
          className="rounded-[22px] bg-card p-3.5 shadow-soft"
        >
          <Tile icon={icon} />
          <p className="mt-2 font-display text-lg leading-tight font-bold">
            {name}
          </p>
          <p className="text-sm text-soft">{what}</p>
        </motion.div>
      ))}
    </div>
  );
}

function MoneyDemo() {
  const gives = useMoments([800, 1700]);
  return (
    <div className="rounded-[26px] bg-card p-5 text-center shadow-soft">
      <div className="flex h-11 justify-center gap-2">
        {["1st give", "2nd give"].slice(0, gives).map((name) => (
          <motion.span
            key={name}
            initial={{ y: -70, opacity: 0, rotate: -8 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 15 }}
            className="flex h-10 items-center gap-1.5 rounded-full bg-tint px-3.5 text-sm font-bold text-accent"
          >
            <CashIcon size={18} /> {name} +₱500
          </motion.span>
        ))}
      </div>
      <div className="mt-2">
        <Amount>{["₱0", "₱500", "₱1,000"][gives]!}</Amount>
      </div>
      <div className="mt-4 flex justify-center gap-4">
        {WALLETS.map((wallet, i) => (
          <motion.div
            key={wallet}
            {...pop(0.25 + i * 0.1)}
            className="flex w-14 flex-col items-center gap-1 text-xs font-semibold text-soft"
          >
            <WalletBadge wallet={wallet} /> {wallet}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function DailyDemo() {
  const done = useMoments([1500]) > 0;
  return (
    <div className="rounded-[26px] bg-card p-5 text-center shadow-soft">
      <p className="font-semibold text-soft">₱1,000 for 10 days</p>
      <div className="mt-3 flex h-20 items-end gap-1.5">
        {Array.from({ length: 10 }, (_, i) => (
          <motion.span
            key={i}
            initial={{ height: "0%" }}
            animate={{ height: "100%" }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 16,
              delay: 0.3 + i * 0.09,
            }}
            className={`flex-1 rounded-t-lg ${i === 0 ? "bg-collar" : "bg-collar/35"}`}
          />
        ))}
      </div>
      <div className="mt-3 h-16">
        {done && (
          <motion.div {...pop(0)}>
            <p className="font-display text-4xl leading-none font-bold">₱100</p>
            <p className="mt-1 text-sm text-soft">safe to spend today</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function SpendDemo() {
  const logged = useMoments([1000, 2100]);
  const rows = [
    {
      icon: BusIcon,
      color: CATEGORY_STYLE.Transport.color,
      name: "Jeepney",
      amount: "₱15",
    },
    {
      icon: FoodIcon,
      color: CATEGORY_STYLE.Food.color,
      name: "Merienda",
      amount: "₱25",
    },
  ];
  return (
    <div className="rounded-[26px] bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-soft">Safe to spend today</p>
          <Amount>{["₱100", "₱85", "₱60"][logged]!}</Amount>
        </div>
        <motion.span
          animate={{ scale: [1, 0.82, 1], rotate: [0, 90, 90] }}
          transition={{
            duration: 0.45,
            delay: 0.65,
            repeat: 1,
            repeatDelay: 0.65,
          }}
          className="grid size-14 place-items-center rounded-full bg-collar text-collar-ink"
        >
          <AddIcon size={28} />
        </motion.span>
      </div>
      <div className="mt-3 h-[104px] space-y-3">
        {rows.slice(0, logged).map(({ icon, color, name, amount }) => (
          <motion.div
            key={name}
            {...slide(0)}
            className="flex items-center gap-3"
          >
            <Tile icon={icon} color={color} />
            <span className="flex-1 font-semibold">{name}</span>
            <span className="font-display text-lg font-bold">{amount}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function PlanDemo() {
  const reached = useMoments([1700]) > 0;
  return (
    <div className="space-y-3">
      <motion.div
        {...slide(0.25)}
        className="flex items-center gap-3 rounded-[22px] bg-card p-4 shadow-soft"
      >
        <Tile icon={BillIcon} />
        <span className="flex-1">
          <b className="block">Boarding</b>
          <span className="text-sm text-soft">Set aside until you pay it</span>
        </span>
        <span className="font-display text-lg font-bold">₱800</span>
      </motion.div>
      <motion.div
        {...slide(0.45)}
        className="rounded-[22px] bg-card p-4 shadow-soft"
      >
        <div className="flex items-center gap-3">
          <Tile icon={GoalIcon} />
          <span className="flex-1">
            <b className="block">New shoes</b>
            <span className="text-sm text-soft">
              {reached ? "You reached it!" : "Saving up"}
            </span>
          </span>
          {reached ? (
            <motion.span
              {...pop(0)}
              className="grid size-9 place-items-center rounded-full bg-collar text-collar-ink"
            >
              <CheckIcon size={20} />
            </motion.span>
          ) : (
            <span className="font-display text-lg font-bold">₱600</span>
          )}
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-well">
          <motion.div
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1, delay: 0.7, ease: "easeInOut" }}
            className="h-full rounded-full bg-collar"
          />
        </div>
      </motion.div>
    </div>
  );
}

function SafeDemo() {
  return (
    <div className="flex items-center justify-center gap-5 rounded-[26px] bg-card p-6 shadow-soft">
      <motion.span
        {...pop(0.25)}
        className="relative grid h-28 w-20 place-items-center rounded-[20px] bg-tint text-accent"
      >
        <PhoneIcon size={44} />
        <motion.span
          {...pop(0.65)}
          className="absolute -right-3 -bottom-2 grid size-10 place-items-center rounded-full bg-collar text-collar-ink"
        >
          <ShieldIcon size={22} />
        </motion.span>
      </motion.span>
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: 44 }}
        transition={{ delay: 1, duration: 0.5 }}
        className="h-1.5 rounded-full bg-collar"
      />
      <motion.span
        {...pop(1.4)}
        className="grid justify-items-center gap-1.5 text-sm font-semibold text-soft"
      >
        <span className="grid size-16 place-items-center rounded-[20px] bg-tint text-accent">
          <BackupIcon size={30} />
        </span>
        Backup file
      </motion.span>
    </div>
  );
}
