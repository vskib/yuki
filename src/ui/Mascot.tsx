import { motion } from "motion/react";
import {
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { catArt, type Mood } from "./catArt";
import { OutfitContext } from "./outfit";

/** How far the pupils can move, in the drawing's units. */
const REACH = 4;
const LOOK_AWAY_MS = 1600;
const PET_MS = 1500;

/** Yuki, in the outfit being worn. Each mood has its own pose and performance (see index.css). The eyes follow a finger or mouse, and
 *  a tap is a pet. Purely decorative, so it is hidden from screen readers.
 *  The drawing is a fixed string from catArt.ts and never contains anything the user typed. */
export function Mascot({
  mood,
  talking = false,
  typing = false,
  className = "",
}: {
  mood: Mood;
  talking?: boolean;
  /** Reads along with what is being typed below, instead of listening. */
  typing?: boolean;
  className?: string;
}) {
  const outfit = useContext(OutfitContext);
  const id = useId().replace(/\W/g, "");
  const html = useMemo(
    () => ({ __html: catArt(mood, outfit, `yk${id}`) }),
    [mood, outfit, id],
  );
  const box = useRef<HTMLDivElement>(null);
  // Counts pets, so petting again restarts the hearts.
  const [pets, setPets] = useState(0);
  const [petted, setPetted] = useState(false);

  useEffect(() => {
    if (mood === "asleep") return;
    let timer: ReturnType<typeof setTimeout>;
    const look = (x: number, y: number) => {
      box.current?.style.setProperty("--look-x", x.toFixed(2));
      box.current?.style.setProperty("--look-y", y.toFixed(2));
    };
    const follow = (event: PointerEvent) => {
      const at = box.current?.getBoundingClientRect();
      if (!at?.width) return;
      const x = event.clientX - (at.left + at.width / 2);
      const y = event.clientY - (at.top + at.height * 0.4);
      const far = Math.hypot(x, y) || 1;
      const pull = Math.min(1, far / 120) * REACH;
      look((x / far) * pull, (y / far) * pull);
      clearTimeout(timer);
      timer = setTimeout(() => look(0, 0), LOOK_AWAY_MS);
    };
    window.addEventListener("pointermove", follow, { passive: true });
    window.addEventListener("pointerdown", follow, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerdown", follow);
    };
  }, [mood]);

  useEffect(() => {
    if (pets === 0) return;
    const timer = setTimeout(() => setPetted(false), PET_MS);
    return () => clearTimeout(timer);
  }, [pets]);

  return (
    <motion.div
      key={mood}
      ref={box}
      aria-hidden
      className={`${className} ${petted ? "yk-petted" : ""} ${talking ? "yk-talking" : ""} ${typing ? "yk-typing" : ""}`}
      style={
        { originY: 1, WebkitTapHighlightColor: "transparent" } as CSSProperties
      }
      initial={{ scaleY: 0.8, scaleX: 1.08, y: 18 }}
      animate={{ scaleY: 1, scaleX: 1, y: 0 }}
      whileTap={{ scaleY: 0.95, scaleX: 1.03 }}
      transition={{ type: "spring", stiffness: 380, damping: 14 }}
      onTap={() => {
        setPetted(true);
        setPets((n) => n + 1);
      }}
      dangerouslySetInnerHTML={html}
    />
  );
}
