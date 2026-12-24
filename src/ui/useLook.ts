import { useSyncExternalStore } from 'react'
import { THEMES, readLook, type Look } from './look'

const KEY = 'yuki-look'
const systemDark = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

let look = readLook(load())

function load(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** Puts the chosen colors on the page. Call once before the first render. */
export function applyLook() {
  const dark = look.mode === 'dark' || (look.mode === 'auto' && systemDark.matches)
  const theme = THEMES[look.theme]
  const { accent, tint } = dark ? theme.dark : theme.light
  const root = document.documentElement
  root.dataset.mode = dark ? 'dark' : 'light'
  const colors = { main: theme.main, 'main-ink': theme.ink, accent, tint }
  for (const [name, value] of Object.entries(colors)) root.style.setProperty(`--c-${name}`, value)
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', dark ? '#0c0e18' : '#f6f7f9'))
}
systemDark.addEventListener('change', applyLook)

export function setLook(change: Partial<Look>) {
  look = { ...look, ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {
    // Storage is blocked: the look still applies until the app closes.
  }
  applyLook()
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useLook = (): Look => useSyncExternalStore(subscribe, () => look)
