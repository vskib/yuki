import { useCallback, useRef } from "react";
import { useSave } from "./Toast";

/** Runs one save at a time and ignores taps meanwhile, so a double tap can never save twice. */
export function useOnce() {
  const save = useSave();
  const busy = useRef(false);
  return useCallback(
    async (work: () => Promise<unknown>, done?: string, then?: () => void) => {
      if (busy.current) return;
      busy.current = true;
      const saved = await save(work, done);
      if (saved && then)
        then(); // the form is closing, so it stays locked
      else
        setTimeout(
          () => {
            busy.current = false;
          },
          saved ? 500 : 0,
        );
    },
    [save],
  );
}
