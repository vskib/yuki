import { useEffect, useState } from 'react'
import { toLocalDate } from '../core/dates'

/** Today's local date. Updates when the app is reopened and when midnight passes. */
export function useToday(): string {
  const [today, setToday] = useState(() => toLocalDate(new Date()))
  useEffect(() => {
    const check = () => setToday(toLocalDate(new Date()))
    // Phones pause timers in the background, so every way of coming back is also a check.
    const timer = setInterval(check, 15_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('focus', check)
    }
  }, [])
  return today
}
