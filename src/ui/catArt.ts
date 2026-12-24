/**
 * Yuki, the mascot: a light grey cat built from a few plain shapes, with big blue eyes and no mouth, so the
 * eyes and the pose carry the feeling. Every moving part is drawn around its own pivot at 0,0 and gets a class;
 * the motion lives in index.css under "Yuki".
 */
export const CAT_NAME = 'Yuki'

export type Mood = 'asleep' | 'happy' | 'alert' | 'worried' | 'wave' | 'love' | 'think' | 'cool'

const COAT = '#c3c8d0'
const SHADE = '#aab0bb'
const EDGE = '#838b98'
const INK = '#25272e'
const EYE = '#3aa6ff'
const GLEAM = '#ffc91f'
const TEAR = '#58aef2'
const HEART = '#f2545b'

const line = (w: number, color: string) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
/** Places a part at its pivot. The inner group moves, so its animation never fights with its position. */
const part = (x: number, y: number, turn: number, name: string, content: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><g class="${name}">${content}</g></g>`

const HEAD = 'M54 67C59 45 70 24 77 16Q82 10 87 15C95 22 102 33 106 43C115 41 125 41 134 43C138 33 145 22 153 15Q158 10 163 16C170 24 181 45 186 67C202 78 210 92 209 109C207 139 172 156 120 156C68 156 33 139 31 109C30 92 38 78 54 67Z'
const STANDING = 'M84 138C73 160 67 190 65 221Q65 227 71 227H111Q114 217 120 217Q126 217 129 227H169Q175 227 175 221C173 190 167 160 156 138Z'
const SITTING = 'M86 138C62 158 52 194 58 219Q60 227 68 227H172Q180 227 182 219C188 194 178 158 154 138Z'
const ARM = 'M-10-5C-14 13-19 28-17 41C-15 56 13 57 15 41C17 28 13 11 10-5Z'
/** A raised arm is longer, so the paw clears the wide head. */
const REACHING = 'M-13-8C-14 18-20 46-18 66C-16 84 15 85 17 66C19 46 13 18 13-8Z'
const JUMPING = 'M84 138C74 160 68 184 67 206Q67 214 76 214H164Q173 214 173 206C172 184 167 160 156 138Z'
const LEG = 'M-22-18L-25 20Q-25 27-18 27H13Q20 27 19 20L18-18Z'
const FOOT = 'M-24 6C-26-14-10-22 4-20C20-18 28-6 25 8C24 16 18 18 10 18H-12C-20 18-23 14-24 6Z'

/** x, y and turn of a limb; its class names the movement. */
type Limb = readonly [x: number, y: number, turn: number, name: string]

const eye = (x: number) =>
  `<ellipse cx="${x}" cy="0" rx="27" ry="35" fill="${EYE}"/><g class="yk-look"><g class="yk-gaze"><ellipse class="yk-pupil" cx="${x}" cy="0" rx="11.500" ry="20" fill="${INK}"/></g></g>`
const OPEN = eye(-33) + eye(33)
const SMILING = `<path d="M-55 9C-51-15-19-15-15 9M15 9C19-15 51-15 55 9" ${line(9, INK)}/>`
const SQUEEZED = `<path d="M-52-15L-20 1L-51 14M52-15L20 1L51 14" ${line(9, INK)}/>`
const CLOSED = `<path d="M-54-2C-49 17-20 17-15-2M15-2C20 17 49 17 54-2" ${line(8, INK)}/>`
const CRYING = `<path d="M-46 4V92H-22V4ZM22 4V92H46V4Z" fill="${TEAR}"/><path class="yk-stream" d="M-38 6V90M-29 20V90M30 6V90M39 20V90" fill="none" stroke="#a9d8ff" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 18"/><path d="M-56 0L-14-4M14-4L56 0" ${line(10, INK)}/>`
const SHADES = part(0, -6, 0, 'yk-shades', `<path d="M-68-14H68L66-6C64 24 52 32 36 32C18 32 9 18 7 0Q0-6-7 0C-9 18-18 32-36 32C-52 32-64 24-66-6Z" fill="${INK}"/><path d="M-50 18L-34-6H-24L-40 22ZM24 18L40-6H50L34 22Z" fill="#6d7280"/><path d="M-70-14H70" ${line(6, INK)}/>`)

const heart = (size: number, edge = '') =>
  `<path ${edge} transform="scale(${size})" d="M0 16C-22 2-18-14-8-14C-3-14 0-10 0-7C0-10 3-14 8-14C18-14 22 2 0 16Z" fill="${HEART}"/>`
const HEARTS = [[40, 38, 0.9, 1], [206, 30, 1.1, 2], [222, 84, 0.7, 3]].map(([x, y, size, i]) => part(x!, y!, 0, `yk-heart yk-n${i}`, heart(size!, 'stroke="#fff" stroke-width="6" stroke-linejoin="round" paint-order="stroke"'))).join('')

const POSES: Record<Mood, { eyes: string; sitting?: boolean; tilt?: number; raised?: readonly Limb[]; behind?: readonly Limb[]; front?: readonly Limb[]; held?: string; extras?: string }> = {
  happy: {
    eyes: SQUEEZED, tilt: -4,
    raised: [[90, 168, 116, 'yk-arm-l'], [150, 168, -116, 'yk-arm-r']],
    extras: part(24, 60, -42, 'yk-spark', `<path d="M-14 0V-14M0-4V-24M14 0V-14" ${line(7, INK)}/>`) + part(218, 60, 42, 'yk-spark', `<path d="M-14 0V-14M0-4V-24M14 0V-14" ${line(7, INK)}/>`),
  },
  alert: {
    eyes: OPEN,
    front: [[80, 196, 205, 'yk-arm-l'], [160, 196, 155, 'yk-arm-r']],
    extras: part(222, 74, 8, 'yk-bang', `<path d="M-9-44L-7-14M11-44L9-14" ${line(10, INK)}/><circle cx="-6" cy="3" r="5.500" fill="${INK}"/><circle cx="8" cy="3" r="5.500" fill="${INK}"/>`),
  },
  worried: {
    eyes: CRYING, sitting: true,
    front: [[92, 178, 38, 'yk-arm-l'], [148, 178, -38, 'yk-arm-r']],
    extras: `<g class="yk-puddle" fill="${TEAR}"><ellipse cx="44" cy="228" rx="18" ry="4.500"/><ellipse cx="198" cy="228" rx="18" ry="4.500"/></g>`,
  },
  asleep: {
    eyes: CLOSED, sitting: true, tilt: 4,
    front: [[90, 172, 12, 'yk-arm-l'], [150, 172, -12, 'yk-arm-r']],
    extras: [[196, 56, 1, 1], [212, 34, 1.3, 2], [232, 8, 1.6, 3]].map(([x, y, s, i]) => part(x!, y!, 8, `yk-z yk-n${i}`, `<path transform="scale(${s})" d="M-6-7H6L-6 7H6" ${line(4.5, INK)}/>`)).join(''),
  },
  wave: {
    eyes: OPEN, tilt: 4,
    raised: [[88, 168, 112, 'yk-waving']],
    behind: [[154, 156, -22, 'yk-arm-r']],
    extras: part(-4, 112, 0, 'yk-swish', `<path d="M4-22C-6-12-10 0-8 12M-8-22C-18-12-22 2-20 14" ${line(5, INK)}/>`),
  },
  love: {
    eyes: SMILING, sitting: true, tilt: -3,
    held: part(120, 186, 0, 'yk-beat', heart(2.5)),
    front: [[78, 164, -28, 'yk-arm-l'], [162, 164, 28, 'yk-arm-r']],
    extras: HEARTS,
  },
  think: {
    eyes: OPEN, tilt: -5,
    behind: [[154, 156, -20, 'yk-arm-r']],
    front: [[82, 196, 215, 'yk-tap']],
    extras: part(220, 58, 10, 'yk-ask', `<path d="M-13-22C-12-42 16-40 14-22C13-10 0-10 0 4" ${line(9, INK)}/><circle cx="0" cy="20" r="5.500" fill="${INK}"/>`),
  },
  cool: {
    eyes: SMILING + SHADES, tilt: 3,
    behind: [[86, 156, 22, 'yk-arm-l']],
    front: [[162, 172, 72, 'yk-arm-r']],
    extras: part(220, 52, 0, 'yk-gleam', `<path d="M0-22C2-6 6-2 22 0C6 2 2 6 0 22C-2 6-6 2-22 0C-6-2-2-6 0-22Z" fill="${GLEAM}"/>`),
  },
}

const limb = ([x, y, turn, name]: Limb) => part(x, y, turn, name, `<path d="${ARM}" fill="${COAT}"/>`)
const limbEdge = ([x, y, turn, name]: Limb) => part(x, y, turn, name, `<path d="${ARM.slice(0, -1)}" ${line(5, EDGE)}/>`)
const reaching = ([x, y, turn, name]: Limb) => part(x, y, turn, name, `<path d="${REACHING}" fill="${COAT}"/>`)
const leg = (x: number, name: string, flip: number) => part(x, 200, 0, name, `<path transform="scale(${flip} 1)" d="${LEG}" fill="${COAT}"/>`)
const foot = (x: number, turn: number) => part(x, 210, turn, 'yk-foot', `<path d="${FOOT}" fill="${COAT}"/><path d="M-24 6C-26-14-10-22 4-20C20-18 28-6 25 8" ${line(2.5, EDGE)}/>`)

export const catArt = (mood: Mood): string => {
  const { eyes, sitting, tilt = 0, raised = [], behind = [], front = [], held = '', extras = '' } = POSES[mood]
  const body = mood === 'happy' ? JUMPING : sitting ? SITTING : STANDING
  // With the arms up, the shadow under the chin would look like a frown.
  const chin = raised.length ? '' : `<ellipse cx="120" cy="146" rx="60" ry="19" fill="${SHADE}"/>`
  const inside = `yk-in-${mood}`
  return `<svg class="yk yk-${mood}" viewBox="0 0 240 236" xmlns="http://www.w3.org/2000/svg">
<clipPath id="${inside}-body"><path d="${body}"/></clipPath><clipPath id="${inside}"><path d="${body}"/><path d="${HEAD}"/></clipPath>
<ellipse class="yk-shadow" cx="120" cy="228" rx="84" ry="6" fill="${INK}" opacity=".22"/>
${part(120, 228, 0, 'yk-body', `<g transform="translate(-120 -228)">
${raised.map(reaching).join('')}${mood === 'happy' ? leg(92, 'yk-leg-l', 1) + leg(148, 'yk-leg-r', -1) : ''}
<path d="${body}" fill="${COAT}"/>
<g clip-path="url(#${inside}-body)">${chin}${behind.map(limbEdge).join('')}</g>
${behind.map(limb).join('')}
${sitting ? foot(70, -8) + foot(170, 8) : ''}
${part(120, 150, tilt, 'yk-head', `<g transform="translate(-120 -150)"><path d="${HEAD}" fill="${COAT}"/>
<g transform="translate(120 101)"><g class="yk-eyes">${eyes}</g><g class="yk-pleased">${SMILING}</g></g></g>`)}
${held}
<g clip-path="url(#${inside})">${front.map(limbEdge).join('')}</g>
${front.map(limb).join('')}
</g>`)}
<g class="yk-extras">${extras}</g><g class="yk-hearts">${HEARTS}</g>
</svg>`
}
