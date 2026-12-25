import { formatDay } from "../core/dates";

/** A little calendar page. The words beside it say the same to screen readers. */
export function DateTile({
  date,
  when,
}: {
  date: string;
  when: "late" | "soon" | "later";
}) {
  const [month, day] = formatDay(date, "short").replace(",", "").split(" ");
  return (
    <span
      aria-hidden
      className={`grid size-12 shrink-0 content-center justify-items-center rounded-2xl leading-none ${{ late: "bg-bad-tint text-bad", soon: "bg-tint text-accent", later: "bg-well" }[when]}`}
    >
      <span
        className={`text-[11px] font-bold uppercase ${when === "later" ? "text-soft" : ""}`}
      >
        {month}
      </span>
      <span className="mt-0.5 font-display text-xl leading-none font-bold">
        {day}
      </span>
    </span>
  );
}
