import { useMemo, useState } from "react";
import { sum } from "../core/budget";
import { spendingReport, type SpendingReport } from "../core/insights";
import { formatMoney } from "../core/money";
import { CATEGORIES, type AppData, type Category } from "../core/types";
import { CATEGORY_STYLE } from "./categories";
import { FitText } from "./FitText";
import { MoneyInIcon, MoneyOutIcon } from "./icons";
import { PopIcon } from "./PopIcon";

const RANGES = [7, 30];
const card = "min-w-0 rounded-[20px] bg-card shadow-card p-3.5";

/** In this order, each color and the next were checked to be told apart by color-blind people, in light and dark. When a category is
 *  missing, others touch, so color is never the only sign: there is a gap between parts, and the biggest three have an icon and a share.
 *  Other is grey, because it is no one thing. */
const RING_COLOR: Record<Category, string> = {
  Food: "stroke-[#eb6834] bg-[#eb6834] dark:stroke-[#d95926] dark:bg-[#d95926]",
  Transport:
    "stroke-[#2a78d6] bg-[#2a78d6] dark:stroke-[#3987e5] dark:bg-[#3987e5]",
  School:
    "stroke-[#1baf7a] bg-[#1baf7a] dark:stroke-[#199e70] dark:bg-[#199e70]",
  "Load/Data":
    "stroke-[#eda100] bg-[#eda100] dark:stroke-[#c98500] dark:bg-[#c98500]",
  Boarding:
    "stroke-[#4a3aa7] bg-[#4a3aa7] dark:stroke-[#9085e9] dark:bg-[#9085e9]",
  Personal:
    "stroke-[#e87ba4] bg-[#e87ba4] dark:stroke-[#d55181] dark:bg-[#d55181]",
  Other:
    "stroke-[#8a8a8a] bg-[#8a8a8a] dark:stroke-[#8f8f8f] dark:bg-[#8f8f8f]",
};

/** Where the money went, and what came in and out, over the same days. */
export function SpendingCards({
  data,
  today,
  onBreakdown,
}: {
  data: AppData;
  today: string;
  onBreakdown: () => void;
}) {
  const [length, setLength] = useState(7);
  const report = useMemo(
    () => spendingReport(data.expenses, today, length),
    [data.expenses, today, length],
  );
  const first = report.days[0]!.date;
  const arrived = sum(
    data.incomes.filter((i) => i.date >= first && i.date <= today),
  );
  return (
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={onBreakdown}
        className={`${card} flex flex-col text-left`}
      >
        <span className="font-display font-bold">Spending</span>
        {report.total > 0 ? (
          <span className="flex flex-1 flex-col items-start gap-2.5 py-2 min-[390px]:flex-row min-[390px]:items-center">
            <Ring categories={report.categories} />
            <span className="grid min-w-0 gap-1.5">
              {report.categories.slice(0, 3).map(({ category, percent }) => (
                <span
                  key={category}
                  className="flex items-center gap-1 text-xs font-semibold"
                >
                  <span
                    aria-hidden
                    data-color
                    className={`size-2 shrink-0 rounded-full ${RING_COLOR[category]}`}
                  />
                  <PopIcon
                    icon={CATEGORY_STYLE[category].icon}
                    size={14}
                    className="shrink-0 text-soft"
                  />
                  <span className="sr-only">{category}</span>
                  {percent}%
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span className="flex-1 py-2 text-sm text-soft">
            Nothing spent in the last {length} days.
          </span>
        )}
        <span className="text-sm font-semibold text-accent">See breakdown</span>
      </button>

      <section aria-label="In and out" className={`${card} flex flex-col`}>
        <h2 className="font-display text-base font-bold">Last {length} days</h2>
        <p className="mt-2 flex items-center gap-1.5 font-display font-bold text-good">
          <MoneyInIcon size={16} className="shrink-0" />
          <span className="sr-only">Money in</span>
          <FitText
            as="span"
            text={formatMoney(arrived)}
            max={18}
            min={12}
            className="block min-w-0 flex-1 break-words"
          />
        </p>
        <p className="mt-1 mb-2.5 flex items-center gap-1.5 font-display font-bold">
          <MoneyOutIcon size={16} className="shrink-0 text-soft" />
          <span className="sr-only">Money out</span>
          <FitText
            as="span"
            text={formatMoney(report.total)}
            max={18}
            min={12}
            className="block min-w-0 flex-1 break-words"
          />
        </p>
        <div
          role="group"
          aria-label="Days to look back"
          className="mt-auto flex rounded-full bg-well p-0.5"
        >
          {RANGES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={length === n}
              aria-label={`Look back ${n} days`}
              onClick={() => setLength(n)}
              className="h-10 min-w-0 flex-1 rounded-full text-xs font-semibold text-soft aria-pressed:bg-collar aria-pressed:text-collar-ink"
            >
              {n} days
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

const SIZE = 68;
const WIDTH = 10;
const RADIUS = (SIZE - WIDTH) / 2;
const AROUND = 2 * Math.PI * RADIUS;
const GAP = 2;

/** The parts keep the app's own order, whatever their size. The biggest one's share is in the middle. */
function Ring({ categories }: { categories: SpendingReport["categories"] }) {
  const total = sum(categories);
  const gap = categories.length > 1 ? GAP : 0;
  let start = 0;
  return (
    <svg
      aria-hidden
      data-color
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="size-[68px] shrink-0"
    >
      <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} fill="none">
        {CATEGORIES.map((category) => {
          const part = categories.find((c) => c.category === category);
          if (!part) return null;
          const length = (part.amount / total) * AROUND;
          const offset = start;
          start += length;
          return (
            <circle
              key={category}
              data-part={category}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              strokeWidth={WIDTH}
              strokeDasharray={`${Math.max(1, length - gap)} ${AROUND}`}
              strokeDashoffset={-offset}
              className={RING_COLOR[category]}
            />
          );
        })}
      </g>
      <text
        x="50%"
        y="50%"
        dy="0.36em"
        textAnchor="middle"
        className="fill-ink font-display text-[15px] font-bold"
      >
        {categories[0]!.percent}%
      </text>
    </svg>
  );
}
