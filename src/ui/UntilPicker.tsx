import { addDays } from "../core/dates";

const CHOICES = [7, 14, 30];

/** Picks the last day the money must last through. Today counts as the first day. */
export function UntilPicker({
  value,
  today,
  onChange,
  error,
}: {
  value: string;
  today: string;
  onChange: (until: string) => void;
  error?: string;
}) {
  return (
    <div>
      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label="How long it should last"
      >
        {CHOICES.map((days) => {
          const until = addDays(today, days - 1);
          return (
            <button
              key={days}
              type="button"
              aria-pressed={value === until}
              onClick={() => onChange(until)}
              className="h-11 rounded-2xl bg-well text-sm font-semibold aria-pressed:bg-collar aria-pressed:text-collar-ink"
            >
              {days} days
            </button>
          );
        })}
      </div>
      <label className="mt-2 grid grid-cols-[auto_1fr] items-center gap-3 text-sm font-medium text-soft">
        Or until
        <input
          type="date"
          value={value}
          min={today}
          max="2100-12-31"
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
          className="field"
        />
      </label>
      {error && (
        <p className="mt-1.5 text-sm font-semibold text-bad">{error}</p>
      )}
    </div>
  );
}
