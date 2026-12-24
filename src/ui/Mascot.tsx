import { motion } from 'motion/react'
import { useMemo } from 'react'
import { catLeaping, catSitting, type Mood } from './catArt'

/** Leaps and floats when happy, otherwise sits.
 *  The drawing is a fixed string from catArt.ts and never contains anything the user typed. */
export function Mascot({ mood, className }: { mood: Mood; className?: string }) {
  const html = useMemo(() => ({ __html: mood === 'happy' ? catLeaping() : catSitting(mood) }), [mood])
  return (
    <motion.div
      key={mood}
      aria-hidden
      className={className}
      style={{ originY: 1 }}
      initial={{ scaleY: 0.8, scaleX: 1.08, y: 18 }}
      animate={{ scaleY: 1, scaleX: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 14 }}
      dangerouslySetInnerHTML={html}
    />
  )
}
