import { useCallback, useEffect, useState } from "react";
import type { Mood } from "./catArt";

const TALK_MS = 1600;
const HOLD_MS = 1900;

interface Reaction {
  /** Nothing when Yuki only talks and keeps the face it had. */
  mood?: Mood;
  talking: boolean;
}

/** Yuki talks, holds the pose for a moment, and is then done. A newer reaction starts over. */
export function useReaction(opening?: Mood) {
  const [reaction, setReaction] = useState<Reaction | null>(
    opening ? { mood: opening, talking: true } : null,
  );
  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(
      () =>
        setReaction(reaction.talking ? { ...reaction, talking: false } : null),
      reaction.talking ? TALK_MS : HOLD_MS,
    );
    return () => clearTimeout(timer);
  }, [reaction]);
  return {
    reaction,
    react: useCallback(
      (mood?: Mood) => setReaction({ mood, talking: true }),
      [],
    ),
    settle: useCallback(() => setReaction(null), []),
  };
}
