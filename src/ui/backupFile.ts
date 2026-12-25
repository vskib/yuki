import { createBackup } from "../core/backup";
import { daysBetween, toLocalDate } from "../core/dates";
import type { AppData } from "../core/types";
import { getSnapshot } from "../db";

const LAST = "yuki-last-backup";
const SNOOZED = "yuki-backup-snoozed";
const REMIND_AFTER_DAYS = 7;
const SNOOZE_DAYS = 3;

function read(key: string): number | null {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function write(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // Storage is blocked, so the reminder may show again. Records are not affected.
  }
}

export const markBackedUp = () => write(LAST);
export const snoozeReminder = () => write(SNOOZED);
export const lastBackupDay = (): string | null => {
  const at = read(LAST);
  return at === null ? null : toLocalDate(new Date(at));
};

const daysSince = (time: number, today: string) =>
  daysBetween(toLocalDate(new Date(time)), today);

/** True when there are new records and the last backup, or the first record, is a week old. */
export function backupIsDue(
  { plan, expenses, incomes, transfers }: AppData,
  today: string,
): boolean {
  const last = read(LAST);
  const snoozed = read(SNOOZED);
  if (snoozed !== null && daysSince(snoozed, today) < SNOOZE_DAYS) return false;
  let oldest = Infinity;
  const utang = plan?.utang ?? [];
  for (const { createdAt } of [
    ...expenses,
    ...incomes,
    ...transfers,
    ...utang,
    ...utang.flatMap((u) => u.payments),
  ]) {
    if (createdAt > (last ?? 0) && createdAt < oldest) oldest = createdAt;
  }
  return (
    oldest !== Infinity && daysSince(last ?? oldest, today) >= REMIND_AFTER_DAYS
  );
}

export async function backupFile(): Promise<File> {
  const now = new Date();
  return new File(
    [createBackup(await getSnapshot(), now)],
    `budget-backup-${toLocalDate(now)}.json`,
    { type: "application/json" },
  );
}

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: file.name,
  });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
