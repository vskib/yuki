export const THEMES = {
  collar: { label: 'Orange', main: '#f47a14', ink: '#2a1408', light: { accent: '#b04500', tint: '#ffe9d8' }, dark: { accent: '#ffa35c', tint: '#3b271c' } },
  matcha: { label: 'Matcha', main: '#86b83f', ink: '#16240a', light: { accent: '#3f6b12', tint: '#e8f3d8' }, dark: { accent: '#b5dc7f', tint: '#26331a' } },
  ube: { label: 'Ube', main: '#a47ce6', ink: '#160a2b', light: { accent: '#6a35b8', tint: '#efe6fc' }, dark: { accent: '#c9a9ff', tint: '#30244a' } },
  sea: { label: 'Sea', main: '#46a5e6', ink: '#06192b', light: { accent: '#0f609f', tint: '#e0f0fc' }, dark: { accent: '#8ccbff', tint: '#1a2f45' } },
  sakura: { label: 'Sakura', main: '#f08cab', ink: '#33101c', light: { accent: '#a82a55', tint: '#fde6ed' }, dark: { accent: '#ffb0c8', tint: '#42222e' } },
  mango: { label: 'Mango', main: '#f5bf2c', ink: '#2b1f04', light: { accent: '#7d5a00', tint: '#fdf2cf' }, dark: { accent: '#ffd666', tint: '#3a2f14' } },
} as const

export const MODES = { auto: 'Match phone', light: 'Light', dark: 'Dark' } as const
export const PATTERNS = { plain: 'Plain', dots: 'Dots', stripes: 'Stripes', paws: 'Paws' } as const

/** Hoodie shading from top to bottom, then the ribbed trim and the hood. */
export const HOODIES = {
  grey: { label: 'Grey', top: '#b9bdc6', bottom: '#8f95a1', rib: '#6d727e', hood: '#cbced5' },
  black: { label: 'Black', top: '#4a4b55', bottom: '#2f3039', rib: '#1f2027', hood: '#5d5f6b' },
  cream: { label: 'Cream', top: '#f3e3c3', bottom: '#dcc396', rib: '#b99b67', hood: '#faeed6' },
  blue: { label: 'Blue', top: '#6d9be0', bottom: '#4b77c0', rib: '#3a61a3', hood: '#7fa9e8' },
  green: { label: 'Green', top: '#7dab7c', bottom: '#548556', rib: '#3f6942', hood: '#97c095' },
  pink: { label: 'Pink', top: '#f3b3c6', bottom: '#dd89a3', rib: '#bd6683', hood: '#f9c9d7' },
} as const

export type Hoodie = keyof typeof HOODIES

export interface Look {
  theme: keyof typeof THEMES
  mode: keyof typeof MODES
  pattern: keyof typeof PATTERNS
  hoodie: Hoodie
}

export const DEFAULT_LOOK: Look = { theme: 'collar', mode: 'auto', pattern: 'plain', hoodie: 'grey' }

/** Reads a saved look, using the default for any part that is missing or unknown. */
export function readLook(text: string | null): Look {
  let saved: unknown
  try {
    saved = JSON.parse(text ?? 'null')
  } catch {
    saved = null
  }
  const raw = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>
  const pick = <T extends object>(options: T, value: unknown, fallback: keyof T): keyof T =>
    typeof value === 'string' && Object.hasOwn(options, value) ? (value as keyof T) : fallback
  return {
    theme: pick(THEMES, raw.theme, DEFAULT_LOOK.theme),
    mode: pick(MODES, raw.mode, DEFAULT_LOOK.mode),
    pattern: pick(PATTERNS, raw.pattern, DEFAULT_LOOK.pattern),
    hoodie: pick(HOODIES, raw.hoodie, DEFAULT_LOOK.hoodie),
  }
}
