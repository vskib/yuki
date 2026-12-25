import { Dialog } from "radix-ui";
import type { Badge, Outfit } from "../core/badges";
import { streak } from "../core/insights";
import type { AppData } from "../core/types";
import { BackupSection } from "./BackupSection";
import { Credits } from "./Credits";
import { CloseIcon, PawIcon } from "./icons";
import { LockSection } from "./LockSection";
import { NicknameSection } from "./Nickname";
import { PopIcon } from "./PopIcon";
import { BADGES_ID, StreakBadges } from "./StreakBadges";
import { ThemeSection } from "./ThemeSection";

interface Props {
  open: boolean;
  /** Opens at the badges instead of the top. */
  atBadges: boolean;
  data: AppData;
  today: string;
  badges: Badge[];
  bestStreak: number;
  onWear: (outfit: Outfit) => void;
  onClose: () => void;
  onTour: () => void;
}

/** Everything about the user and this phone, away from the money itself. */
export function Settings({
  open,
  atBadges,
  data,
  today,
  badges,
  bestStreak,
  onWear,
  onClose,
  onTour,
}: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            if (!atBadges) return;
            e.preventDefault();
            const card = document.getElementById(BADGES_ID);
            card?.focus({ preventScroll: true });
            card?.scrollIntoView();
          }}
          className="fixed inset-0 z-40 overflow-y-auto bg-page outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
        >
          <div className="mx-auto max-w-md space-y-4 px-4 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
            <div className="flex items-center justify-between">
              <Dialog.Title className="px-1 text-[28px] font-bold">
                Settings
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="grid size-11 place-items-center rounded-full bg-card shadow-soft"
              >
                <CloseIcon size={20} />
              </Dialog.Close>
            </div>
            <NicknameSection nickname={data.nickname ?? ""} />
            <ThemeSection />
            <StreakBadges
              badges={badges}
              best={bestStreak}
              current={streak(data.expenses, today)}
              onWear={onWear}
            />
            <LockSection />
            <BackupSection data={data} />
            <button
              type="button"
              onClick={onTour}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-card font-bold text-accent shadow-soft"
            >
              <PopIcon icon={PawIcon} size={20} /> Watch Yuki's tour again
            </button>
            <Credits />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
