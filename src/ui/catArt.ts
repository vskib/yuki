/**
 * Yuki, the mascot, drawn from the owner's cat: white coat with soft cream shading, tall pink ears, a pink
 * nose with a few brown freckles, and an orange collar with a lime tab and steel ring, over a hoodie.
 * When happy it raises a paw and holds a coin, like a lucky cat.
 * Plain SVG text so the app and the icon script share one drawing.
 */
export const CAT_NAME = 'Yuki'

export type Mood = 'asleep' | 'happy' | 'alert' | 'worried'

const LINE = '#5a3d36'
const stroke = (w: number, color = LINE) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
const outline = (w = 4) => `stroke="${LINE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
const mirror = (content: string) => `<g transform="translate(240 0) scale(-1 1)">${content}</g>`

const HEAD = 'M120 42C168 42 199 70 201 106C202 118 204 125 201 135C194 161 160 174 120 174S46 161 39 135C36 125 38 118 39 106C41 70 72 42 120 42Z'

export interface HoodieColors {
  top: string
  bottom: string
  rib: string
  hood: string
}
const GREY: HoodieColors = { top: '#b9bdc6', bottom: '#8f95a1', rib: '#6d727e', hood: '#cbced5' }

const defs = (hoodie: HoodieColors) => `<defs>
  <linearGradient id="cat-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffefb"/><stop offset="1" stop-color="#f7ebe0"/></linearGradient>
  <linearGradient id="cat-ear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2a9a3"/><stop offset="1" stop-color="#fbd9d0"/></linearGradient>
  <radialGradient id="cat-cream"><stop offset="0" stop-color="#ecc98f" stop-opacity=".75"/><stop offset="1" stop-color="#ecc98f" stop-opacity="0"/></radialGradient>
  <radialGradient id="cat-blush"><stop offset="0" stop-color="#f79a8e" stop-opacity=".6"/><stop offset="1" stop-color="#f79a8e" stop-opacity="0"/></radialGradient>
  <radialGradient id="cat-iris" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#f0b13c"/><stop offset="1" stop-color="#a8641a"/></radialGradient>
  <linearGradient id="cat-hoodie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hoodie.top}"/><stop offset="1" stop-color="${hoodie.bottom}"/></linearGradient>
  <clipPath id="cat-head"><path d="${HEAD}"/></clipPath>
</defs>`

const eye = `<ellipse cx="80" cy="114" rx="17" ry="19" fill="url(#cat-iris)" ${outline()}/>
  <ellipse cx="81" cy="114" rx="11.5" ry="14.5" fill="#2c1a18"/>
  <circle cx="75" cy="106" r="6" fill="#fff"/><circle cx="86" cy="121" r="3" fill="#fff" opacity=".9"/>`
const openEyes = eye + `<g transform="translate(80 0)">${eye}</g>`

const EYES: Record<Mood, string> = {
  asleep: `<path d="M65 114q15 12 30 0M145 114q15 12 30 0" ${stroke(4.5)}/>`,
  happy: openEyes,
  alert: openEyes,
  worried: `${openEyes}<path d="M62 91q10-9 22-10M178 91q-10-9-22-10" ${stroke(4)}/>`,
}

const smile = `<path d="M120 138v4M108 142q6 8 12 0 6 8 12 0" ${stroke(3.4)}/>`
const MOUTHS: Record<Mood, string> = {
  asleep: smile,
  happy: `<path d="M111 146q9 20 18 0z" fill="#d9626a" ${outline(3.2)}/><path d="M120 138v4M106 141q7 9 14 1 7 8 14-1" ${stroke(3.4)}/>`,
  alert: smile,
  worried: `<path d="M120 138v4M111 150q9-9 18 0" ${stroke(3.4)}/>`,
}

const EAR = `<path d="M47 94C39 66 38 36 45 18c3-7 9-8 15-3 17 13 34 26 45 38z" fill="url(#cat-fur)" ${outline()}/>
  <path d="M55 74C51 58 50 42 54 31c13 9 24 18 32 27z" fill="url(#cat-ear)"/>`

const head = (mood: Mood): string => {
  const droop = mood === 'worried' ? ' transform="rotate(-16 70 74)"' : ''
  const ear = (cls: string) => `<g${droop}><g class="${cls}">${EAR}</g></g>`
  return `${ear('cat-ear-l')}${mirror(ear('cat-ear-r'))}
  <path d="${HEAD}" fill="url(#cat-fur)"/>
  <g clip-path="url(#cat-head)">
    <ellipse cx="160" cy="54" rx="50" ry="34" fill="url(#cat-cream)"/><ellipse cx="70" cy="56" rx="38" ry="26" fill="url(#cat-cream)" opacity=".7"/>
    <circle cx="58" cy="139" r="19" fill="url(#cat-blush)"/><circle cx="182" cy="139" r="19" fill="url(#cat-blush)"/>
  </g>
  <path d="${HEAD}" ${stroke(4)}/>
  <g class="cat-eyes">${EYES[mood]}</g>
  ${MOUTHS[mood]}
  <path d="M112 130q8-4 16 0c2 1 1 3-1 5l-7 5-7-5c-2-2-3-4-1-5z" fill="#f08b8d" ${outline(2.8)}/>
  <g fill="#a8694a" opacity=".85"><circle cx="133" cy="135" r="1.4"/><circle cx="137" cy="139" r="1.1"/><circle cx="104" cy="136" r="1.1"/></g>
  <path d="M45 128l-24-4M45 138l-23 4M195 128l24-4M195 138l23 4" ${stroke(2.2, '#b8a096')}/>`
}

const COLLAR = `<path d="M80 164q40 20 80 0l3 11q-43 23-86 0z" fill="#f47a14" ${outline(3.6)}/>
  <rect x="114" y="179" width="12" height="11" rx="3" fill="#b7cf2c" ${outline(3)}/>
  <circle cx="120" cy="197" r="6.5" ${stroke(6)}/><circle cx="120" cy="197" r="6.5" ${stroke(2.8, '#d5dbe2')}/>`

/** Ribbed trim for the hem and cuffs. */
const trim = (d: string, width: number, rib: string) => `<path d="${d}" ${stroke(width)}/><path d="${d}" ${stroke(width - 6, rib)}/>`

/** The hood lying behind the neck, with its drawstrings. */
const hood = (color: string) => `<path d="M60 150c-4 32 26 56 60 56s64-24 60-56z" fill="${color}" ${outline()}/>
  <path d="M97 199q-3 12 0 23M143 199q3 12 0 23" ${stroke(6)}/><path d="M97 199q-3 12 0 23M143 199q3 12 0 23" ${stroke(2.6, '#fffaf2')}/>`

const TAIL = 'M170 250c36 6 50-18 38-37-6-9-17-6-16 4'
const body = (rib: string) => `<g class="cat-tail"><path d="${TAIL}" ${stroke(25)}/><path d="${TAIL}" ${stroke(17, '#fbf1e7')}/></g>
  <path d="M82 160C62 184 54 214 58 240c2 18 18 24 62 24s60-6 62-24c4-26-4-56-24-80z" fill="url(#cat-hoodie)" ${outline()}/>
  <path d="M60 246q60 22 120 0l-2 10q-10 8-58 8t-58-8z" fill="${rib}" ${outline(3.4)}/>`

const foot = `<path d="M62 262c-6-14 3-24 17-24s23 10 17 24z" fill="#fffefb" ${outline()}/><path d="M74 253v8M84 253v8" ${stroke(2.8)}/>`
const FEET = foot + mirror(foot)

const pawsDown = (rib: string) => `<path d="M95 250c-3-14-3-24-1-34M145 250c3-14 3-24 1-34M120 250v-20" ${stroke(3.4)}/>
  <path d="M93 263c-4-14 3-21 13-21s16 7 13 21zM121 263c-3-14 3-21 13-21s17 7 13 21z" fill="#fffefb" ${outline()}/>
  <path d="M102 255v7M110 255v7M130 255v7M138 255v7" ${stroke(2.8)}/>
  ${trim('M97 245h19M124 245h19', 12, rib)}`

const COIN = `<g transform="translate(-13 2)"><circle cx="126" cy="230" r="21" fill="#f6bd2f" ${outline()}/><circle cx="126" cy="230" r="14.5" ${stroke(2.2, '#c98a12')}/>
  <path d="M121 240v-19h6a5.5 5.5 0 010 11h-6M116 224h19M116 229h19" ${stroke(2.8, '#8a5a08')}/></g>`

/** Limbs are filled first and outlined with an open line, so they blend into the body. */
const limb = (d: string) => `<path d="${d}" fill="#fffcf7"/><path d="${d}" ${stroke(4)}/>`

const coinPaw = (rib: string) => `${limb('M160 196c-5 11-13 17-23 20-11 4-10 21 3 23 17 3 32-8 35-26')}<path d="M134 224h7M136 231h6" ${stroke(2.8)}/>
  <path d="M160 194c-3 8-7 13-12 17l7 26c12-3 20-12 21-26z" fill="url(#cat-hoodie)"/><path d="M160 194c-3 8-7 13-12 17M155 237c12-3 20-12 21-26" ${stroke(4)}/>${trim('M150 213l6 21', 12, rib)}`
const raised = (rib: string) => `<g class="cat-arm">${limb('M84 176C66 180 50 172 40 157c6-14-3-31-19-33-17-2-30 11-29 27 1 12 8 20 18 23 9 24 32 42 58 41')}
  <path d="M90 172C68 180 52 172 42 159L21 193C32 206 48 215 68 215H92z" fill="url(#cat-hoodie)"/><path d="M84 176C66 180 50 172 42 159M21 193C32 206 48 215 68 215" ${stroke(4)}/>${trim('M41 162L23 189', 13, rib)}
  <ellipse cx="16" cy="152" rx="8.5" ry="6.5" fill="#f4a3a1"/><g fill="#f4a3a1"><circle cx="4" cy="143" r="3.6"/><circle cx="15" cy="137" r="3.9"/><circle cx="27" cy="142" r="3.6"/></g></g>`

const svg = (cls: string, x: number, hoodie: HoodieColors, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 6 ${226 - x} ${x < 0 ? 272 : 262}" class="${cls}">${defs(hoodie)}${content}</svg>`

export const catArt = (mood: Mood, hoodie: HoodieColors = GREY): string =>
  mood === 'happy'
    ? svg('', -16, hoodie, `<ellipse class="cat-shadow" cx="122" cy="270" rx="74" ry="6" fill="#2a1408" opacity=".28"/><g class="cat-float">${body(hoodie.rib) + raised(hoodie.rib) + FEET + hood(hoodie.hood) + COIN + coinPaw(hoodie.rib) + COLLAR + head(mood)}</g>`)
    : svg('cat-sit', 6, hoodie, body(hoodie.rib) + FEET + pawsDown(hoodie.rib) + hood(hoodie.hood) + COLLAR + head(mood))

/** Head only, placed inside a square for the app icon. `scale` is the head's share of the square. */
export const catIcon = (scale: number, radius: number): string => {
  const s = (512 * scale) / 206
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs(GREY)}
  <rect width="512" height="512" rx="${radius}" fill="#f47a14"/>
  <g transform="translate(${256 - 120 * s} ${256 - 93 * s}) scale(${s})">${head('happy')}</g></svg>`
}
