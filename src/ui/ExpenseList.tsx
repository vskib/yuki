import type { Expense } from "../core/types";
import { formatMoney } from "../core/money";
import { CATEGORY_STYLE } from "./categories";
import { PopIcon } from "./PopIcon";

export function ExpenseList({
  expenses,
  onEdit,
}: {
  expenses: Expense[];
  onEdit: (e: Expense) => void;
}) {
  return (
    <ul>
      {expenses.map((e, i) => {
        const { icon, color } = CATEGORY_STYLE[e.category];
        return (
          <li key={e.id} className="border-line not-first:border-t">
            <button
              type="button"
              onClick={() => onEdit(e)}
              className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left active:bg-well"
            >
              <span
                className="grid size-9 shrink-0 place-items-center rounded-xl text-white"
                style={{ background: color }}
              >
                <PopIcon icon={icon} size={18} delay={Math.min(i, 6) * 0.05} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {e.note || e.category}
                </span>
                <span className="block text-sm text-soft">
                  {e.note ? `${e.category}, ${e.wallet}` : e.wallet}
                </span>
              </span>
              <span className="font-display text-lg font-bold">
                {formatMoney(e.amount)}
              </span>
              <span className="sr-only">Edit</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
