import { motion } from "motion/react";
import type { Tip } from "../core/guide";
import { Mascot } from "./Mascot";

/** Yuki lounges on the edge of the first card, with a tip about the page. */
export function Guide({ tip }: { tip: Tip }) {
  return (
    <section
      aria-label="Yuki's tip"
      className="relative z-1 -mt-1 !mb-[-10px] flex items-center pl-1"
    >
      <Mascot
        mood={tip.mood}
        className="yk-on-card w-28 shrink-0 max-[350px]:w-24 [&_svg]:block [&_svg]:overflow-visible"
      />
      <motion.div
        key={tip.text}
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: "spring",
          stiffness: 420,
          damping: 20,
          delay: 0.08,
        }}
        style={{ originX: 0 }}
        className="relative mb-4 ml-3 min-w-0 flex-1 rounded-[20px] bg-card px-4 py-3 shadow-card max-[350px]:mt-6"
      >
        <span
          aria-hidden
          className="absolute top-1/2 -left-1.5 size-4 -translate-y-1/2 rotate-45 rounded-[3px] bg-card"
        />
        <p
          className={`relative text-[15px] leading-snug font-semibold break-words ${tip.mood === "worried" ? "text-bad" : ""}`}
        >
          {tip.text}
        </p>
      </motion.div>
    </section>
  );
}
