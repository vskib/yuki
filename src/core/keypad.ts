/** Applies one keypad press to the typed amount, refusing presses that could not be valid money. */
export function pressKey(text: string, key: string): string {
  if (key === "back") return text.slice(0, -1);
  const [pesos = "", cents] = text.split(".");
  if (key === ".") return cents !== undefined ? text : `${pesos || "0"}.`;
  if (cents !== undefined) return cents.length < 2 ? text + key : text;
  if (pesos === "0") return key;
  return pesos.replaceAll(",", "").length < 8 ? text + key : text;
}
