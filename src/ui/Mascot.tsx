import { motion } from 'motion/react'
import { useMemo } from 'react'
import { catArt, type Mood } from './catArt'
import { HOODIES } from './look'
import { useLook } from './useLook'

/** Waves a paw and floats when happy, otherwise sits.
 *  The drawing is a fixed string from catArt.ts and never contains anything the user typed. */
export function Mascot({ mood, className }: { mood: Mood; className?: string }) {
  const { hoodie } = useLook()
  const html = useMemo(() => ({ __html: catArt(mood, HOODIES[hoodie]) }), [mood, hoodie])
  return (
    <motion.div
      key={mood + hoodie}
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
