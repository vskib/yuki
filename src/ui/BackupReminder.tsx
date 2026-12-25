import { useState } from "react";
import type { AppData } from "../core/types";
import {
  backupFile,
  backupIsDue,
  download,
  lastBackupDay,
  markBackedUp,
  snoozeReminder,
} from "./backupFile";
import { BackupIcon } from "./icons";
import { PopIcon } from "./PopIcon";
import { useToast } from "./Toast";

export function BackupReminder({
  data,
  today,
}: {
  data: AppData;
  today: string;
}) {
  const [hidden, setHidden] = useState(false);
  const toast = useToast();
  if (hidden || !backupIsDue(data, today)) return null;

  const backUp = async () => {
    try {
      download(await backupFile());
      markBackedUp();
      setHidden(true);
      toast("Backup exported");
    } catch {
      toast("The backup could not be created. Try again.", "bad");
    }
  };
  return (
    <section
      aria-label="Backup reminder"
      className="rounded-[20px] bg-card shadow-card p-4"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-tint text-accent">
          <PopIcon icon={BackupIcon} size={20} />
        </span>
        <div>
          <p className="font-semibold">
            {lastBackupDay()
              ? "It's been a while since your last backup"
              : "You haven't made a backup yet"}
          </p>
          <p className="text-sm text-soft">
            Your records exist only on this phone.
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            snoozeReminder();
            setHidden(true);
          }}
          className="h-11 rounded-full bg-well font-bold"
        >
          Later
        </button>
        <button
          type="button"
          onClick={() => void backUp()}
          className="h-11 rounded-full bg-tint font-bold text-accent"
        >
          Back up now
        </button>
      </div>
    </section>
  );
}
