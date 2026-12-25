import { useState, type FormEvent } from "react";
import { isValidDate } from "../core/dates";
import type { Reserve } from "../core/types";
import { setBillDue } from "../db";
import { SheetHeader } from "./Sheet";
import { useOnce } from "./useOnce";

/** Adds, changes or removes the day a bill is due. Nothing is saved until a button is tapped. */
export function DueForm({
  bill,
  onClose,
}: {
  bill: Reserve;
  onClose: () => void;
}) {
  const [due, setDue] = useState(bill.due ?? "");
  const [error, setError] = useState<string>();
  const once = useOnce();
  const save = (day: string | null) =>
    void once(
      () => setBillDue(bill.id, day),
      day ? "Due date saved" : "Due date removed",
      onClose,
    );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isValidDate(due)) return setError("Choose a valid date.");
    save(due);
  };
  return (
    <form onSubmit={submit} noValidate>
      <SheetHeader title="Due date" />
      <label className="mt-4 block font-medium text-soft">
        <span className="block break-words">When is {bill.name} due?</span>
        <input
          type="date"
          value={due}
          min="2000-01-01"
          max="2100-12-31"
          aria-invalid={Boolean(error)}
          onChange={(e) => {
            setDue(e.target.value);
            setError(undefined);
          }}
          className="field mt-1.5"
        />
      </label>
      {error && (
        <p className="mt-1.5 text-sm font-semibold text-bad">{error}</p>
      )}
      <button
        type="submit"
        className="mt-4 h-14 w-full rounded-full bg-collar font-display text-lg font-bold text-collar-ink"
      >
        Save
      </button>
      {bill.due && (
        <button
          type="button"
          onClick={() => save(null)}
          className="mt-2 h-11 w-full font-semibold text-bad"
        >
          Remove due date
        </button>
      )}
    </form>
  );
}
