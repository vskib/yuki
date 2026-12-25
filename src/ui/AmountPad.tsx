import { motion } from "motion/react";
import { pressKey } from "../core/keypad";
import { BackspaceIcon } from "./icons";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];

interface Props {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function AmountInput({ value, onChange, error }: Props) {
  return (
    <>
      <label className="mt-2 flex items-center justify-center gap-1 font-display text-5xl font-bold">
        <span aria-hidden className="text-3xl text-soft">
          ₱
        </span>
        <span className="sr-only">Amount in pesos</span>
        {/* inputMode none: the keypad replaces the phone keyboard, but a real keyboard still works. */}
        <input
          id="amount"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode="none"
          autoComplete="off"
          placeholder="0"
          maxLength={16}
          aria-invalid={Boolean(error)}
          aria-describedby="amount-error"
          style={{ width: `${Math.max(1, value.length) * 0.62 + 0.2}em` }}
          className="h-16 max-w-[80%] bg-transparent text-5xl outline-none placeholder:text-soft/50"
        />
      </label>
      <p
        id="amount-error"
        className="text-center text-sm font-semibold text-bad"
      >
        {error}
      </p>
    </>
  );
}

export function Keypad({ value, onChange }: Props) {
  return (
    <div
      className="mt-3 grid grid-cols-3 gap-1.5"
      role="group"
      aria-label="Keypad"
    >
      {KEYS.map((key) => (
        <motion.button
          key={key}
          type="button"
          whileTap={{ scale: 0.88 }}
          aria-label={
            key === "back"
              ? "Delete last digit"
              : key === "."
                ? "Decimal point"
                : key
          }
          onClick={() => onChange(pressKey(value, key))}
          className="grid h-[50px] place-items-center rounded-2xl bg-well font-display text-2xl font-semibold"
        >
          {key === "back" ? <BackspaceIcon size={24} /> : key}
        </motion.button>
      ))}
    </div>
  );
}
