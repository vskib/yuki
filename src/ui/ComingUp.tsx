import { formatDay } from "../core/dates";
import { comingUp, dueSays } from "../core/due";
import { formatMoney } from "../core/money";
import type { Reserve } from "../core/types";
import { DateTile } from "./DateTile";

const SHORT_LIST = 3;
const COLOR = {
  late: "bg-bad-tint text-bad",
  soon: "bg-tint text-accent",
  later: "bg-well text-soft",
};

/** Bills with a due day, on Today. Nothing without one. */
export function ComingUp({
  bills,
  today,
  onPay,
  onAll,
}: {
  bills: Reserve[];
  today: string;
  onPay: (bill: Reserve) => void;
  onAll: () => void;
}) {
  const { bills: dated, total } = comingUp(bills);
  if (dated.length === 0) return null;
  return (
    <section
      aria-label="Coming up"
      className="rounded-[20px] bg-card shadow-card px-3 pt-4 pb-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-2">
        <h2 className="text-lg font-bold">Coming up</h2>
        <span className="font-semibold text-soft">
          {formatMoney(total)} set aside
        </span>
      </div>
      <ul>
        {dated.slice(0, SHORT_LIST).map((bill) => {
          const { text, when } = dueSays(bill.due, today);
          return (
            <li key={bill.id} className="border-line not-first:border-t">
              <button
                type="button"
                onClick={() => onPay(bill)}
                className="flex min-h-16 w-full items-center gap-3 px-2 py-2 text-left"
              >
                <DateTile date={bill.due} when={when} />
                {/* A huge amount moves under the name instead of widening the page. */}
                <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {bill.name}
                    </span>
                    <span
                      className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${COLOR[when]}`}
                    >
                      {text}
                      <span className="sr-only">
                        , {formatDay(bill.due)}. Mark as paid,
                      </span>
                    </span>
                  </span>
                  <span className="font-display text-lg font-bold">
                    {formatMoney(bill.amount)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {dated.length > SHORT_LIST && (
        <button
          type="button"
          onClick={onAll}
          className="h-11 w-full font-semibold text-accent"
        >
          See all {dated.length} bills
        </button>
      )}
    </section>
  );
}
