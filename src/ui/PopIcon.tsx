import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'

interface Props {
  icon: LucideIcon
  size?: number
  strokeWidth?: number
  delay?: number
  /** Change this value to pop the icon again. */
  pop?: string | number | boolean
  className?: string
}

/** An icon that springs into place when it appears and whenever `pop` changes. */
export function PopIcon({ icon: Icon, size = 22, strokeWidth = 2.2, delay = 0, pop, className }: Props) {
  return (
    <motion.span
      key={String(pop)}
      aria-hidden
      className={`inline-grid shrink-0 place-items-center ${className ?? ''}`}
      initial={{ scale: 0.3, rotate: -18 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 520, damping: 13, delay }}
    >
      <Icon size={size} strokeWidth={strokeWidth} />
    </motion.span>
  )
}
