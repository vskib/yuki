import { motion } from "motion/react";
import { useContext, useId, useMemo } from "react";
import type { Badge, Outfit } from "../core/badges";
import { badgeArt } from "./badgeArt";
import { CAT_NAME } from "./catArt";
import { BadgeIcon } from "./icons";
import { OutfitContext } from "./outfit";

export const BADGES_ID = "streak-badges";
const plural = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

/** The drawing is a fixed string from badgeArt.ts and never contains anything the user typed. */
function BadgeArt({
  badge,
  className = "",
}: {
  badge: Badge;
  className?: string;
}) {
  const id = useId().replace(/\W/g, "");
  const html = useMemo(
    () => ({ __html: badgeArt(badge, `badge${id}`) }),
    [badge, id],
  );
  return (
    <span
      aria-hidden
      className={`block font-display [&_svg]:block [&_svg]:w-full ${className}`}
      dangerouslySetInnerHTML={html}
    />
  );
}

interface Props {
  badges: Badge[];
  best: number;
  /** The streak right now. */
  current: number;
  onWear: (outfit: Outfit) => void;
}

/** Every badge, in Settings. Tapping an earned one puts its outfit on. */
export function StreakBadges({ badges, best, current, onWear }: Props) {
  const wearing = useContext(OutfitContext);
  const earned = badges.filter((b) => b.earnedOn).length;
  const next = badges.find((b) => !b.earnedOn);
  return (
    <section
      id={BADGES_ID}
      tabIndex={-1}
      aria-labelledby={`${BADGES_ID}-title`}
      className="outline-none scroll-mt-[calc(env(safe-area-inset-top)+16px)] rounded-[20px] bg-card shadow-card p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={`${BADGES_ID}-title`} className="text-lg font-bold">
          Streak badges
        </h2>
        <p className="text-sm text-soft">
          {earned} of {badges.length}
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {badges.map((badge) => (
          <li key={badge.days}>
            {badge.earnedOn ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                aria-pressed={wearing === badge.outfit}
                aria-label={`${badge.days}-day badge: wear the ${badge.name} outfit`}
                onClick={() => onWear(badge.outfit)}
                className="block w-full rounded-2xl border-3 border-transparent p-1 text-center text-sm font-semibold aria-pressed:border-collar"
              >
                <BadgeArt badge={badge} />
                <span className="mt-0.5 block">{badge.name}</span>
              </motion.button>
            ) : (
              <div className="border-3 border-transparent p-1 text-center text-sm text-soft">
                <BadgeArt badge={badge} />
                <span className="sr-only">{badge.days}-day badge: </span>
                <span className="mt-0.5 block">Locked</span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {next && (
        <div aria-hidden className="mt-4 h-2 rounded-full bg-well">
          <div
            className="h-2 rounded-full bg-collar"
            style={{ width: `${(current * 100) / next.days}%` }}
          />
        </div>
      )}
      <p className="mt-2 font-semibold">
        {next
          ? `${current ? `${next.days - current} more day${next.days - current === 1 ? "" : "s"}` : plural(next.days)} in a row for the next badge.`
          : "You earned every badge!"}
      </p>
      <p className="text-sm text-soft">
        Best streak: {plural(best)}.
        {earned > 0 &&
          ` Tap a badge you've earned to change ${CAT_NAME}'s outfit.`}
      </p>
      {earned > 0 && (
        <button
          type="button"
          aria-pressed={wearing === "cap"}
          onClick={() => onWear("cap")}
          className="mt-3 h-11 w-full rounded-full bg-well font-semibold aria-pressed:bg-collar aria-pressed:text-collar-ink"
        >
          Orange cap
        </button>
      )}
    </section>
  );
}

/** On Today, only on the day a badge is first earned. */
export function NewBadge({
  badge,
  onSee,
}: {
  badge: Badge;
  onSee: () => void;
}) {
  const wearing = useContext(OutfitContext) === badge.outfit;
  return (
    <motion.section
      aria-label="New badge"
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 20 }}
      className="flex items-center gap-3 rounded-[20px] bg-card shadow-card p-4"
    >
      <BadgeArt badge={badge} className="w-24 shrink-0" />
      <div className="min-w-0">
        <h2 className="text-lg leading-tight font-bold">
          {badge.days} days in a row!
        </h2>
        <p className="mt-1 text-soft">
          You earned the {badge.name} outfit.{wearing && " I'm wearing it now."}
        </p>
        <button
          type="button"
          onClick={onSee}
          className="mt-2 flex h-11 items-center gap-2 rounded-full bg-tint px-4 font-display font-bold whitespace-nowrap text-accent"
        >
          <BadgeIcon size={18} /> See badges
        </button>
      </div>
    </motion.section>
  );
}
