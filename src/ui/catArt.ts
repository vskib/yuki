/**
 * The mascot, drawn from the owner's cat: white coat with cream patches, tall pink ears, a pink nose
 * with brown freckles, and an orange collar with a lime tab and steel ring.
 * Plain SVG text so the app and the icon script share one drawing.
 */
export type Mood = 'asleep' | 'happy' | 'alert' | 'worried'

const LINE = '#3a2b2b'
const stroke = (w: number, color = LINE) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`

const openEye = (x: number, look = 0, r = 15) => `
  <ellipse cx="${x}" cy="119" rx="${r}" ry="${r + 2}" fill="#d9a531" stroke="${LINE}" stroke-width="4"/>
  <ellipse cx="${x + look}" cy="120" rx="${r - 5}" ry="${r - 1}" fill="#241a1c"/>
  <circle cx="${x + look - 4}" cy="113" r="4.4" fill="#fff"/><circle cx="${x + look + 4}" cy="126" r="2" fill="#fff" opacity=".8"/>`

const EYES: Record<Mood, string> = {
  asleep: `<path d="M75 119q13 11 27 3M138 122q14 8 27-3" ${stroke(4.5)}/><path d="M77 121l-6 3M163 121l6 3" ${stroke(3)}/>`,
  happy: `<path d="M75 123q13-17 27 0M138 123q14-17 27 0" ${stroke(5)}/>`,
  alert: openEye(88) + openEye(152),
  worried: `${openEye(88, 1, 16)}${openEye(152, -1, 16)}<path d="M69 98q12-9 25-10M171 98q-12-9-25-10" ${stroke(4.5)}/>`,
}

const MOUTHS: Record<Mood, string> = {
  asleep: `<path d="M120 145v5M106 151q7 6 14-1 7 7 14 1" ${stroke(3.6)}/>`,
  happy: `<path d="M107 151q13 24 26 0-7 4-13-2-6 6-13 2z" fill="#8c2f3a" stroke="${LINE}" stroke-width="3.6" stroke-linejoin="round"/><path d="M113 160q7-5 14 0-7 6-14 0z" fill="#f08a93"/>`,
  alert: `<path d="M120 145v5M106 151q7 6 14-1 7 7 14 1" ${stroke(3.6)}/>`,
  worried: `<path d="M120 145v4M109 157q5-7 11-1 6-6 11 1" ${stroke(3.6)}/>`,
}

const DEFS = `<defs>
  <linearGradient id="cat-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf9"/><stop offset="1" stop-color="#f3e8df"/></linearGradient>
  <linearGradient id="cat-ear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eea6a0"/><stop offset="1" stop-color="#f9d5cd"/></linearGradient>
  <clipPath id="cat-head"><path d="M120 60C167 60 198 88 198 126c0 36-34 58-78 58s-78-22-78-58C42 88 73 60 120 60z"/></clipPath>
</defs>`

const ear = (cls: string, flip = false) => `<g${flip ? ' transform="translate(240 0) scale(-1 1)"' : ''}><g class="${cls}">
  <path d="M50 108C39 74 36 38 43 17c2-6 7-7 12-3 21 14 40 32 53 52z" fill="url(#cat-fur)" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M58 89C51 66 48 45 51 31c14 10 27 22 36 36z" fill="url(#cat-ear)"/>
  <path d="M62 86q-1-14-5-24M70 80q-2-12-7-21" ${stroke(3, '#fff4ec')}/></g></g>`

export const catHead = (mood: Mood): string => `
  ${ear('cat-ear-l')}${ear('cat-ear-r', true)}
  <path d="M120 60C167 60 198 88 198 126c0 36-34 58-78 58s-78-22-78-58C42 88 73 60 120 60z" fill="url(#cat-fur)"/>
  <g clip-path="url(#cat-head)">
    <path d="M124 56c-4 22 4 38 24 42 22 4 42-2 50-20L176 50z" fill="#ecd3a8" opacity=".75"/>
    <path d="M44 92c14 10 30 6 38-8 5-9 4-18 0-26L50 66z" fill="#ecd3a8" opacity=".5"/>
    <path d="M42 140c10 34 50 44 78 44s68-10 78-44v50H42z" fill="#e6d3c8" opacity=".55"/>
    <ellipse cx="68" cy="143" rx="14" ry="8" fill="#f5b3a6" opacity=".6"/><ellipse cx="172" cy="143" rx="14" ry="8" fill="#f5b3a6" opacity=".6"/>
  </g>
  <path d="M120 60C167 60 198 88 198 126c0 36-34 58-78 58s-78-22-78-58C42 88 73 60 120 60z" ${stroke(5)}/>
  <path d="M112 72v11M121 70v14M130 72v11" ${stroke(3.4, '#d9b985')}/>
  <g class="cat-eyes">${EYES[mood]}</g>
  ${MOUTHS[mood]}
  <path d="M109 134q11-6 22 0c2 2 0 5-3 7l-8 6-8-6c-3-2-5-5-3-7z" fill="#ee8c8e" stroke="${LINE}" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M114 136q5-2 9 0" ${stroke(2.2, '#ffd0cd')}/>
  <g fill="#9a5b3c"><circle cx="134" cy="143" r="1.9"/><circle cx="138" cy="139" r="1.3"/><circle cx="131" cy="148" r="1.4"/><circle cx="139" cy="146" r="1.2"/><circle cx="105" cy="141" r="1.3"/></g>
  <path d="M58 146q-22-3-39 1M60 155q-19 2-34 11M182 146q22-3 39 1M180 155q19 2 34 11" ${stroke(2.6, '#a8958c')}/>`

/** Collar with the lime tab and steel ring. */
const COLLAR = `
  <path d="M72 183q48 27 96 0l3 14q-51 29-102 0z" fill="#f47a14" stroke="${LINE}" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M80 191q40 19 80 0" ${stroke(2.4, '#ffb066')}/>
  <rect x="112" y="199" width="16" height="15" rx="4" fill="#b7cf2c" stroke="${LINE}" stroke-width="3.6"/>
  <circle cx="120" cy="222" r="8.5" fill="none" stroke="${LINE}" stroke-width="7"/><circle cx="120" cy="222" r="8.5" fill="none" stroke="#c9d0d8" stroke-width="3.4"/>`

const BODY = `
  <g class="cat-tail"><path d="M176 268c44 4 52-30 34-46-8-7-18 0-13 9" ${stroke(25)}/><path d="M176 268c44 4 52-30 34-46-8-7-18 0-13 9" ${stroke(16, '#f8eee5')}/></g>
  <path d="M78 178c-20 24-30 62-25 104h134c5-42-5-80-25-104z" fill="url(#cat-fur)" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M97 210c-8 24-8 44-4 72h54c4-28 4-48-4-72-16 8-30 8-46 0z" fill="#fffdfa"/>
  <path d="M61 239c8-3 15 1 17 12l2 31H56c-1-17 0-32 5-43z" fill="#ecd3a8" opacity=".45"/>
  <path d="M92 282c-4-16 2-25 13-25s17 9 14 25M121 282c-3-16 3-25 14-25s17 9 13 25" fill="#fffdf9" stroke="${LINE}" stroke-width="4.5"/>
  <path d="M102 273v9M110 273v9M131 273v9M139 273v9" ${stroke(3)}/>`

/** A limb: a thick outline with a slightly thinner coat-colored line on top. */
const limb = (d: string, width: number) => `<path d="${d}" ${stroke(width)}/><path d="${d}" ${stroke(width - 9, '#fbf2ea')}/>`

/** A raised paw showing its pink pads, drawn on the left and mirrored for the right. */
const raisedArm = (cls: string, flip = false) => `<g${flip ? ' transform="translate(240 0) scale(-1 1)"' : ''}><g class="${cls}">
  ${limb('M94 208C58 214 18 196 2 156', 32)}
  <path d="M-19 146c-8-6-7-17 1-19-2-10 9-16 16-9 7-7 18-1 16 8 9 1 12 12 5 19 3 14-7 23-18 23s-22-9-20-22z" fill="#fffdf9" stroke="${LINE}" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M-9 151c0-8 5-11 9-11s10 3 10 10c0 6-5 8-10 8s-9-2-9-7z" fill="#f2a0a0"/>
  <g fill="#f2a0a0"><circle cx="-12" cy="135" r="3.6"/><circle cx="-1" cy="129" r="3.8"/><circle cx="11" cy="134" r="3.6"/></g></g></g>`

/** Mid-leap with both paws in the air. */
const LEAP = `
  <g class="cat-tail-leap">${limb('M160 262c40 22 74 2 70-30-2-18-20-22-26-10', 25)}</g>
  ${raisedArm('cat-arm-l')}${raisedArm('cat-arm-r', true)}
  <g class="cat-leg">${limb('M98 262c-8 16-12 28-10 42', 36)}<path d="M74 308c-4 14 4 20 15 20s18-7 15-20" fill="#fffdf9" stroke="${LINE}" stroke-width="4.5" stroke-linecap="round"/><path d="M84 320v7M94 320v7" ${stroke(3)}/></g>
  <path d="M80 180c-14 24-18 52-10 76 8 22 30 30 52 29 26-1 46-12 50-36 4-24-2-48-12-69z" fill="url(#cat-fur)" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M98 208c-8 20-8 42 2 58 12 10 34 9 44-1 8-17 7-38-1-57-14 8-30 8-45 0z" fill="#fffdfa"/>
  ${limb('M150 262c14 4 28 12 34 22', 36)}<path d="M178 268c14-2 24 4 24 15s-9 18-20 16-18-9-16-17" fill="#fffdf9" stroke="${LINE}" stroke-width="4.5" stroke-linecap="round"/><path d="M193 280l7-1M192 290l7 2" ${stroke(3)}/>`

const svg = (viewBox: string, cls: string, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" class="${cls}">${DEFS}${content}</svg>`

export const catSitting = (mood: Mood): string =>
  svg('8 4 230 278', 'cat-sit', BODY + COLLAR + catHead(mood))

export const catLeaping = (): string =>
  svg('-26 4 292 330', 'cat-float', LEAP + COLLAR + catHead('happy'))

/** Head only, placed inside a square for the app icon. `scale` is the head's share of the square. */
export const catIcon = (scale: number, radius: number): string => {
  const s = (512 * scale) / 206
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${DEFS}
  <rect width="512" height="512" rx="${radius}" fill="#f47a14"/>
  <g transform="translate(${256 - 120 * s} ${256 - 99 * s}) scale(${s})">${catHead('happy')}</g></svg>`
}
