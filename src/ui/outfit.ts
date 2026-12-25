/** What Yuki wears. Kept in localStorage because it belongs to this phone; the badges themselves come from the records. */
import { createContext } from "react";
import { isOutfit, type Outfit, type OutfitChoice } from "../core/badges";

const CHOICE_KEY = "yuki-outfit";
/** Read by the lock screen, which shows Yuki before any records are opened. */
const WORN_KEY = "yuki-wearing";

export const OutfitContext = createContext<Outfit>("cap");

export function readOutfitChoice(stored: string | null): OutfitChoice | null {
  try {
    const raw = JSON.parse(stored ?? "null") as Partial<OutfitChoice> | null;
    return raw && isOutfit(raw.outfit) && Number.isSafeInteger(raw.highest)
      ? { outfit: raw.outfit, highest: raw.highest! }
      : null;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked, so this is forgotten when the app closes.
  }
}

export const loadOutfitChoice = () => readOutfitChoice(read(CHOICE_KEY));
export const saveOutfitChoice = (choice: OutfitChoice) =>
  write(CHOICE_KEY, JSON.stringify(choice));
export const noteWorn = (outfit: Outfit) => write(WORN_KEY, outfit);
export function lastWorn(): Outfit {
  const worn = read(WORN_KEY);
  return isOutfit(worn) ? worn : "cap";
}
