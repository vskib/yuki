import { motion } from "motion/react";
import {
  BillIcon,
  CashIcon,
  GoalIcon,
  MoveIcon,
  UtangIcon,
  type Icon,
} from "./icons";
import { PopIcon } from "./PopIcon";

/** The parts of the Money tab that can be gone to directly. */
export type MoneySection = "bills" | "utang" | "goals";

export function QuickActions({
  onAddMoney,
  onMove,
  onSection,
}: {
  onAddMoney: () => void;
  onMove: () => void;
  onSection: (section: MoneySection) => void;
}) {
  const actions: { label: string; icon: Icon; run: () => void }[] = [
    { label: "Add money", icon: CashIcon, run: onAddMoney },
    { label: "Move money", icon: MoveIcon, run: onMove },
    { label: "Bills", icon: BillIcon, run: () => onSection("bills") },
    { label: "Utang", icon: UtangIcon, run: () => onSection("utang") },
    { label: "Goals", icon: GoalIcon, run: () => onSection("goals") },
  ];
  return (
    <section aria-labelledby="quick-actions">
      <h2 id="quick-actions" className="px-1 text-lg font-bold">
        Quick actions
      </h2>
      <div className="mt-2 grid grid-cols-5 gap-1.5">
        {actions.map(({ label, icon, run }) => (
          <motion.button
            key={label}
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={run}
            className="flex min-w-0 flex-col items-center gap-1.5 text-center text-xs leading-tight font-medium text-soft"
          >
            <span className="grid size-[54px] place-items-center rounded-[18px] bg-card text-accent shadow-card">
              <PopIcon icon={icon} size={23} />
            </span>
            {label}
          </motion.button>
        ))}
      </div>
    </section>
  );
}
