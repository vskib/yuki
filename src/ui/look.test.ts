import { describe, expect, it } from 'vitest'
import { DEFAULT_LOOK, HOODIES, THEMES, readLook } from './look'

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe.each(Object.entries(THEMES))('%s theme is readable', (_name, t) => {
  it.each([
    ['button text', t.ink, t.main], ['accent on its tint', t.light.accent, t.light.tint], ['accent on a card', t.light.accent, '#ffffff'],
    ['dark accent on its tint', t.dark.accent, t.dark.tint], ['dark accent on a card', t.dark.accent, '#171a28'],
  ])('%s', (_what, text, background) => expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5))
})

describe('readLook', () => {
  it('returns a saved look', () => {
    const look = { theme: 'ube', mode: 'dark', pattern: 'paws', hoodie: 'black' }
    expect(readLook(JSON.stringify(look))).toEqual(look)
  })
  it('falls back for anything missing or unknown', () => {
    for (const bad of [null, '', '{', '[]', '5', '{"theme":"constructor","mode":1}']) expect(readLook(bad)).toEqual(DEFAULT_LOOK)
    expect(readLook('{"theme":"sea"}')).toEqual({ ...DEFAULT_LOOK, theme: 'sea' })
  })
  it('defaults to the grey hoodie', () => expect(HOODIES[DEFAULT_LOOK.hoodie].label).toBe('Grey'))
})
