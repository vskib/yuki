/** Largest single amount: ₱10,000,000.00. Keeps every total far inside safe integers. */
export const MAX_CENTAVOS = 1_000_000_000;

export type MoneyResult =
  { ok: true; value: number } | { ok: false; error: string };

const MONEY = /^(?:₱\s*)?(\d+|\d{1,3}(?:,\d{3})+)?(?:\.(\d{0,2}))?$/;

/** Reads typed text as centavos using whole numbers only, never a decimal number. */
export function parseMoney(input: string): MoneyResult {
  const text = input.trim();
  if (text === "") return { ok: false, error: "Enter an amount." };
  const match = MONEY.exec(text);
  const pesos = match?.[1]?.replaceAll(",", "") ?? "";
  const cents = match?.[2] ?? "";
  if (!match || (pesos === "" && cents === "")) {
    return {
      ok: false,
      error: "Use numbers with up to 2 decimals, like 45 or 45.50.",
    };
  }
  const tooLarge = {
    ok: false,
    error: `The most you can enter is ${formatMoney(MAX_CENTAVOS)}.`,
  } as const;
  const trimmed = pesos.replace(/^0+(?=\d)/, "");
  if (trimmed.length > 9) return tooLarge;
  const value = Number(trimmed || "0") * 100 + Number(cents.padEnd(2, "0"));
  return value > MAX_CENTAVOS ? tooLarge : { ok: true, value };
}

function split(centavos: number): [string, string] {
  const abs = Math.abs(centavos);
  return [String(Math.trunc(abs / 100)), String(abs % 100).padStart(2, "0")];
}

export function formatMoney(centavos: number): string {
  const [pesos, cents] = split(centavos);
  return `${centavos < 0 ? "-" : ""}₱${pesos.replace(/\B(?=(\d{3})+$)/g, ",")}.${cents}`;
}

/** The text to show in an input when editing a stored amount. */
export function centavosToInput(centavos: number): string {
  const [pesos, cents] = split(centavos);
  return cents === "00" ? pesos : `${pesos}.${cents}`;
}

export const isMoney = (v: unknown, min = 0): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= MAX_CENTAVOS;
