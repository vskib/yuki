import { motion } from "motion/react";
import {
  AddIcon,
  ChatIcon,
  DashboardIcon,
  HistoryIcon,
  HomeIcon,
  WalletIcon,
  type Icon,
} from "./icons";
import { PopIcon } from "./PopIcon";
import { useReadingDown } from "./useScroll";

export type Tab = "today" | "dashboard" | "history" | "money";
export const TABS: { id: Tab; label: string; icon: Icon }[] = [
  { id: "today", label: "Today", icon: HomeIcon },
  { id: "dashboard", label: "Dashboard", icon: DashboardIcon },
  { id: "history", label: "History", icon: HistoryIcon },
  { id: "money", label: "Money", icon: WalletIcon },
];

const EASE =
  "duration-[350ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";

/** The tabs in a glass pill, with the add button in a circle of its own beside it. Reading down the page shrinks the
 *  pill to the open tab's icon; scrolling up a little or tapping it brings the tabs back. */
export function TabBar({
  tab,
  onTab,
  onAdd,
  onChat,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  onAdd: () => void;
  /** Missing until there is something to talk about. */
  onChat?: () => void;
}) {
  const [small, showTabs] = useReadingDown(tab);
  const open = TABS.findIndex(({ id }) => id === tab);
  return (
    <div
      data-bar
      className="pointer-events-none fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)-14px),20px)] z-30 mx-auto h-14 max-w-[408px] *:pointer-events-auto min-[375px]:inset-x-5"
    >
      {onChat && (
        <motion.button
          type="button"
          aria-label="Tell Yuki what you spent"
          whileTap={{ scale: 0.88 }}
          onClick={onChat}
          className="absolute right-0 bottom-full mb-3 grid size-14 place-items-center rounded-full text-accent glass"
        >
          <PopIcon icon={ChatIcon} />
        </motion.button>
      )}
      <div
        data-pill
        className={`absolute bottom-0 left-0 overflow-hidden rounded-full glass transition-[width,height] ${EASE} ${small ? "size-12" : "h-14 w-[calc(100%-64px)]"}`}
      >
        <nav
          aria-label="Main"
          inert={small}
          className={`absolute inset-x-[3px] inset-y-0 flex ${small ? "opacity-0" : ""}`}
        >
          {/* One highlight glides between the tabs. A CSS transition stays smooth while the next tab renders. */}
          <span
            aria-hidden
            data-highlight
            style={{
              width: `${100 / TABS.length}%`,
              translate: `${open * 100}%`,
            }}
            className={`pointer-events-none absolute inset-y-[3px] left-0 rounded-full bg-ink/[0.09] transition-[translate] ${EASE}`}
          />
          {TABS.map(({ id, label, icon }) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={on ? "page" : undefined}
                onClick={() => onTab(id)}
                className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] leading-none font-semibold text-ink"
              >
                {/* Only the icon is orange: small orange words are too hard to read on glass. */}
                <PopIcon
                  icon={icon}
                  size={22}
                  className={on ? "text-accent" : ""}
                />
                {label}
              </button>
            );
          })}
        </nav>
        {small && (
          <button
            type="button"
            aria-label="Show the tabs"
            onClick={showTabs}
            className="absolute inset-0 grid place-items-center rounded-full text-accent"
          >
            <PopIcon icon={TABS[open]!.icon} size={22} />
          </button>
        )}
      </div>
      <motion.button
        type="button"
        aria-label="Add expense"
        whileTap={{ scale: 0.86, rotate: 90 }}
        transition={{ type: "spring", stiffness: 500, damping: 14 }}
        onClick={onAdd}
        className={`absolute right-0 bottom-0 grid place-items-center rounded-full bg-collar text-collar-ink shadow-[inset_0_1.5px_1px_rgb(255_255_255/0.5),var(--shadow)] transition-[width,height] ${EASE} ${small ? "size-12" : "size-14"}`}
      >
        <PopIcon icon={AddIcon} size={26} />
      </motion.button>
    </div>
  );
}
