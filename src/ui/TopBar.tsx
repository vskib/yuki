import { motion } from "motion/react";
import { useContext } from "react";
import { SettingsIcon, StreakIcon, UpdateIcon } from "./icons";
import { PopIcon } from "./PopIcon";
import { UpdateContext } from "./update";
import { useScrolled } from "./useScroll";

/** Glass buttons that stay at the top while the page moves under them. */
export function TopBar({
  streak,
  onStreak,
  onSettings,
}: {
  /** Days in a row, or 0 to leave it out. */
  streak: number;
  onStreak: () => void;
  onSettings: () => void;
}) {
  const update = useContext(UpdateContext);
  const scrolled = useScrolled();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto max-w-md">
      {/* The page fades out under the buttons, so they never sit on half a word. */}
      <div
        aria-hidden
        className={`absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top)+76px)] bg-linear-to-b from-page from-35% to-transparent transition-opacity duration-200 ${scrolled ? "" : "opacity-0"}`}
      />
      <div className="relative flex items-start justify-between px-4 pt-[calc(env(safe-area-inset-top)+20px)] *:pointer-events-auto min-[375px]:px-5">
        {streak > 1 ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={onStreak}
            className="relative grid size-11 place-items-center rounded-full text-accent glass"
          >
            <PopIcon icon={StreakIcon} size={22} pop={streak} />
            <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-collar px-1 font-display text-xs font-bold text-collar-ink">
              {streak}
            </span>
            <span className="sr-only">days in a row logged. See badges</span>
          </motion.button>
        ) : (
          <span />
        )}
        <div className="flex h-11 items-center rounded-full glass">
          {update.waiting && (
            <motion.button
              type="button"
              aria-label="Update the app"
              whileTap={{ scale: 0.88 }}
              onClick={update.offer}
              className="grid h-full w-11 place-items-center text-accent"
            >
              <span className="grid size-8 place-items-center rounded-full bg-collar text-collar-ink">
                <PopIcon icon={UpdateIcon} size={20} />
              </span>
            </motion.button>
          )}
          <motion.button
            type="button"
            aria-label="Settings"
            whileTap={{ scale: 0.88 }}
            onClick={onSettings}
            className="grid h-full w-[42px] place-items-center rounded-full text-ink"
          >
            <PopIcon icon={SettingsIcon} size={22} />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
