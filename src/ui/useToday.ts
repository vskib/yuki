import { useEffect, useState } from "react";
import { toLocalDate } from "../core/dates";

/** Something read from the clock. Updates when the app is reopened and as time passes.
 *  `read` must be a function that stays the same between renders. */
export function useClock<T extends string>(read: (now: Date) => T): T {
  const [value, setValue] = useState(() => read(new Date()));
  useEffect(() => {
    const check = () => setValue(read(new Date()));
    // Phones pause timers in the background, so every way of coming back is also a check.
    const timer = setInterval(check, 15_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("focus", check);
    };
  }, [read]);
  return value;
}

/** Today's local date. */
export const useToday = (): string => useClock(toLocalDate);
