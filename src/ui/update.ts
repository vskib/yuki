/** Whether a new version is waiting, for the button beside Settings. UpdatePopup.tsx finds it and offers it. */
import { createContext } from "react";

export const UpdateContext = createContext<{
  waiting: boolean;
  /** Brings the message back after "Later". */
  offer: () => void;
}>({ waiting: false, offer: () => {} });

const KEY = "yuki-update-later";

/** The day "Later" was last tapped, as a local date. The message stays away for the rest of it. */
export function laterDay(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveLaterDay(day: string | null) {
  try {
    if (day === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, day);
  } catch {
    // Storage is blocked, so this is forgotten when the app closes.
  }
}
