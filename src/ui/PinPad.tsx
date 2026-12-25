import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { BackspaceIcon } from "./icons";
import { PIN_LENGTH } from "./lock";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

/** Collects a PIN and hands it over once complete. Clears itself after each try. */
export function PinPad({
  onPin,
  disabled = false,
}: {
  onPin: (pin: string) => Promise<void> | void;
  disabled?: boolean;
}) {
  const [pin, setPin] = useState("");
  const busy = useRef(false);

  const press = async (key: string) => {
    if (busy.current || disabled) return;
    if (key === "back") return setPin(pin.slice(0, -1));
    const next = pin + key;
    setPin(next);
    if (next.length < PIN_LENGTH) return;
    busy.current = true;
    try {
      await onPin(next);
    } finally {
      busy.current = false;
      setPin("");
    }
  };
  const latest = useRef(press);
  latest.current = press;

  // Lets a real keyboard type the PIN too.
  useEffect(() => {
    const type = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^\d$/.test(event.key)) void latest.current(event.key);
      if (event.key === "Backspace") void latest.current("back");
    };
    window.addEventListener("keydown", type);
    return () => window.removeEventListener("keydown", type);
  }, []);

  return (
    <div className="mx-auto w-full max-w-72">
      <div
        role="status"
        aria-label={`${pin.length} of ${PIN_LENGTH} digits entered`}
        className="flex h-6 items-center justify-center gap-3.5"
      >
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <motion.span
            key={i}
            animate={{ scale: i < pin.length ? 1.2 : 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 14 }}
            className={`size-3.5 rounded-full ${i < pin.length ? "bg-collar" : "bg-line"}`}
          />
        ))}
      </div>
      <div
        className="mt-5 grid grid-cols-3 gap-2.5"
        role="group"
        aria-label="PIN keypad"
      >
        {KEYS.map((key) =>
          key === "" ? (
            <span key="gap" />
          ) : (
            <motion.button
              key={key}
              type="button"
              disabled={disabled}
              whileTap={{ scale: 0.88 }}
              aria-label={key === "back" ? "Delete last digit" : key}
              onClick={() => void press(key)}
              className="grid h-16 place-items-center rounded-3xl bg-card font-display text-2xl font-semibold shadow-soft disabled:opacity-45"
            >
              {key === "back" ? <BackspaceIcon size={24} /> : key}
            </motion.button>
          ),
        )}
      </div>
    </div>
  );
}
