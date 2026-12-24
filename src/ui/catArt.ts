/**
 * Yuki, the mascot, drawn from the owner's cat: long upright ears, a slim face, a pale gold forehead, a pink
 * nose with tiny brown freckles, and an orange collar with a lime tab and steel ring. Wears a grey hoodie.
 * Each part that moves is its own group; the motion lives in index.css under "Yuki".
 */
export const CAT_NAME = 'Yuki'

export type Mood = 'asleep' | 'happy' | 'alert' | 'worried'

const FUR_EDGE = '#cdb5a2'
const INK = '#4a332d'
const KNIT_EDGE = '#666d7b'
const line = (w: number, color: string) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
const mirror = (content: string) => `<g transform="translate(244 0) scale(-1 1)">${content}</g>`
/** A soft limb: one thick stroke with a slightly thicker one behind it as the edge. */
const limb = (d: string, w: number, color: string, edge: string) => `<path d="${d}" ${line(w + 3.4, edge)}/><path d="${d}" ${line(w, color)}/>`

const FACE = 'M122 44C149 44 172 53 183 73C191 88 194 103 192 116C190 127 184 136 175 143C160 156 142 163 122 163S84 156 69 143C60 136 54 127 52 116C50 103 53 88 61 73C72 53 95 44 122 44Z'
const EYEBALL = 'M74 107C75 95 84 88 94 88C104 88 111 97 110 108C109 117 101 122.5 92 122C82 121.5 75 116 74 107Z'

const DEFS = `<defs>
  <linearGradient id="yk-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf9"/><stop offset=".62" stop-color="#fffaf4"/><stop offset="1" stop-color="#ecdccd"/></linearGradient>
  <linearGradient id="yk-ear" x1=".2" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#dc958c"/><stop offset="1" stop-color="#f8cfc4"/></linearGradient>
  <radialGradient id="yk-gold"><stop offset="0" stop-color="#e3bd7c" stop-opacity=".62"/><stop offset="1" stop-color="#e3bd7c" stop-opacity="0"/></radialGradient>
  <radialGradient id="yk-blush"><stop offset="0" stop-color="#f49a8a" stop-opacity=".34"/><stop offset="1" stop-color="#f49a8a" stop-opacity="0"/></radialGradient>
  <radialGradient id="yk-iris" cx=".5" cy=".8" r=".8"><stop offset="0" stop-color="#f7c65b"/><stop offset=".55" stop-color="#d98d25"/><stop offset="1" stop-color="#8f4f13"/></radialGradient>
  <linearGradient id="yk-knit" x1=".1" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#c3c8d1"/><stop offset=".55" stop-color="#a2a8b4"/><stop offset="1" stop-color="#7f8694"/></linearGradient>
  <linearGradient id="yk-hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b92a0"/><stop offset="1" stop-color="#cdd1d9"/></linearGradient>
  <radialGradient id="yk-coin" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffe68f"/><stop offset=".55" stop-color="#f7bd2c"/><stop offset="1" stop-color="#d28d0c"/></radialGradient>
  <clipPath id="yk-eye"><path d="${EYEBALL}"/></clipPath>
  <clipPath id="yk-face"><path d="${FACE}"/></clipPath>
</defs>`

const EAR = `<path d="M55 90C46 62 41 28 46 6C48-3 56-5 62 1C80 17 97 34 106 50C92 64 74 80 55 90Z" fill="url(#yk-fur)" stroke="${FUR_EDGE}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M61 76C54 54 50 30 53 14C54 9 58 9 61 12C75 26 86 39 93 51C84 61 73 70 61 76Z" fill="url(#yk-ear)"/>
  <path d="M60 78C62 66 66 58 70 52C70 60 72 64 72 68C75 60 79 54 84 50C84 56 86 58 89 58L84 72Z" fill="#fffaf4"/>`

/** How far the upper lid rests over the eye, in units. A relaxed cat is a little sleepy. */
const LID: Record<Mood, number> = { asleep: 0, happy: 4.5, alert: 0, worried: 3 }
const lidLine = (y: number) => `M73.5 ${106 - y * 0.15}C76 ${94 + y * 0.75} 85 ${88 + y} 94.5 ${88 + y}C104 ${88 + y} 110.5 ${97 + y * 0.6} 110.5 ${107 - y * 0.1}`
const eyeball = `<path d="${EYEBALL}" fill="url(#yk-iris)"/>`
const lid = (y: number) => `<g clip-path="url(#yk-eye)"><path d="${lidLine(y)}" ${line(12, '#3a2015')} opacity=".2"/></g>
  <path d="M74 108C75 116 82 121.5 92 122C101 122.5 109 117 110 108" ${line(1.8, '#8a5a40')}/>
  ${y ? `<path d="M71 107C72 92 83 85 94 85C106 85 113.5 95 113.5 108L110.5 ${107 - y * 0.1}C110.5 ${97 + y * 0.6} 104 ${88 + y} 94.5 ${88 + y}C85 ${88 + y} 76 ${94 + y * 0.75} 73.5 ${106 - y * 0.15}Z" fill="#fffbf5"/>` : ''}<path d="${lidLine(y)}" ${line(3.8, INK)}/>`
const gaze = (x: number, wide: boolean) => `<g class="yk-look"><g class="yk-gaze"><ellipse cx="${x}" cy="107" rx="${wide ? 11 : 8.8}" ry="${wide ? 13.4 : 12.4}" fill="#20120e"/><circle cx="${x - 4}" cy="102.5" r="3.8" fill="#fff"/><circle cx="${x + 4}" cy="114" r="1.8" fill="#fff" opacity=".85"/></g></g>`
const SHUT = `<path d="M73 105C79 116 99 118 110 108" ${line(3.8, INK)}/>`

const eyes = (mood: Mood) => {
  if (mood === 'asleep') return SHUT + mirror(SHUT)
  const brows = mood === 'worried' ? `<path d="M73 82C80 75 88 72 97 73M171 82C164 75 156 72 147 73" ${line(3, '#b3927d')}/>` : ''
  // The pupils are never mirrored, so both eyes look the same way and catch the light from the same side.
  const top = lid(LID[mood])
  return `<g class="yk-open">${eyeball}${mirror(eyeball)}<g clip-path="url(#yk-eye)">${gaze(93, mood !== 'happy')}</g>${mirror(`<g clip-path="url(#yk-eye)">${mirror(gaze(151, mood !== 'happy'))}</g>`)}${top}${mirror(top)}</g><g class="yk-shut">${SHUT}${mirror(SHUT)}</g>${brows}`
}

const MOUTH: Record<Mood, string> = {
  asleep: `<path d="M122 137V141M109 141C113 147 119 147 122 141C125 147 131 147 135 141" ${line(2.7, INK)}/>`,
  happy: `<path d="M113.5 144C115 156 129 156 130.5 144C127 146 124 145 122 142C120 145 117 146 113.5 144Z" fill="#c2505a"/><path d="M117 151.500C119.5 148.5 124.5 148.5 127 151.500C124.5 154 119.5 154 117 151.500Z" fill="#f0949a"/><path d="M122 137V142M107 141C111 148 119 147 122 142C125 147 133 148 137 141" ${line(2.7, INK)}/>`,
  alert: `<path d="M122 137V141M111 143C115 147 120 145 122 141C124 145 129 147 133 143" ${line(2.7, INK)}/>`,
  worried: `<path d="M122 137V142M112 149C116 143 128 143 132 149" ${line(2.7, INK)}/>`,
}

const WHISKERS = `<path d="M62 128C48 124 34 123 20 126M62 134C49 133 37 136 26 142" ${line(1.5, '#c8b3a4')}/>`

const head = (mood: Mood): string => {
  const ear = (cls: string) => `<g${mood === 'worried' ? ' transform="translate(3 8) rotate(-26 82 72)"' : ''}><g class="${cls}">${EAR}</g></g>`
  return `<g class="yk-ears">${ear('yk-ear-a')}${mirror(ear('yk-ear-b'))}</g>
  <path d="${FACE}" fill="url(#yk-fur)"/>
  <g clip-path="url(#yk-face)">
    <ellipse cx="150" cy="58" rx="50" ry="36" fill="url(#yk-gold)"/><ellipse cx="84" cy="62" rx="36" ry="30" fill="url(#yk-gold)" opacity=".75"/>
    <circle cx="66" cy="132" r="19" fill="url(#yk-blush)"/><circle cx="178" cy="132" r="19" fill="url(#yk-blush)"/>
  </g>
  <path d="${FACE}" ${line(2.2, FUR_EDGE)}/>
  <ellipse cx="122" cy="141" rx="25" ry="15" fill="#fffefc" opacity=".55"/>
  <g class="yk-whisker">${WHISKERS}</g>${mirror(`<g class="yk-whisker">${WHISKERS}</g>`)}
  ${eyes(mood)}
  ${MOUTH[mood]}
  <path d="M113 128C116 125 128 125 131 128C133 130 131 133 128 135L124 138.300C123 139 121 139 120 138.300L116 135C113 133 111 130 113 128Z" fill="#ec8a8c"/><path d="M116 128.600C118 127.4 122 127.3 125 127.8" ${line(1.8, '#fbc4c0')}/>
  <g fill="#9a6242"><circle cx="134.5" cy="129" r="1.2"/><circle cx="136.5" cy="133" r="1"/><circle cx="133" cy="136.5" r=".9"/><circle cx="110" cy="132" r="1"/><circle cx="140" cy="130.5" r=".7"/></g>`
}

const COLLAR = `<path d="M88 157C104 169 140 169 156 157L157 167C140 180 104 180 87 167Z" fill="#f47a14"/><path d="M88 166C105 178 139 178 156 166" ${line(2, '#c25a06')}/>
  <g class="yk-tag"><rect x="117.5" y="172" width="9" height="9" rx="2.5" fill="#b7cf2c"/><circle cx="122" cy="186" r="5.6" ${line(2.8, '#78808d')}/><circle cx="122" cy="186" r="5.6" ${line(1.2, '#eef1f5')}/></g>`

/** Back of the hood, behind the neck; then the front edges that fold over the shoulders. */
const HOOD_BACK = `<path d="M66 158C62 138 88 134 122 134S182 138 178 158C176 178 152 190 122 190S68 178 66 158Z" fill="#767d8b"/>`
const HOOD_FRONT = `<path d="M66 154C60 172 78 192 112 200C116 201 119 198 119 195C101 189 88 178 86 160C80 154 70 150 66 154Z" fill="url(#yk-hood)" stroke="${KNIT_EDGE}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M178 154C184 172 166 192 132 200C128 201 125 198 125 195C143 189 156 178 158 160C164 154 174 150 178 154Z" fill="url(#yk-hood)" stroke="${KNIT_EDGE}" stroke-width="1.8" stroke-linejoin="round"/>
  <g class="yk-string"><path d="M107 196C104 206 105 214 104 222" ${line(3.2, '#f7f3ec')}/><path d="M104 220V226" ${line(4.2, '#f47a14')}/></g>
  <g class="yk-string"><path d="M137 196C140 205 139 211 140 218" ${line(3.2, '#f7f3ec')}/><path d="M140 216V222" ${line(4.2, '#f47a14')}/></g>`

const TORSO = `<path d="M88 160C70 176 57 208 57 236C57 250 68 256 84 256H160C176 256 187 250 187 236C187 208 174 176 156 160Z" fill="url(#yk-knit)" stroke="${KNIT_EDGE}" stroke-width="1.8"/>
  <path d="M59 242C90 250 154 250 185 242C184 251 174 256 160 256H84C70 256 60 251 59 242Z" fill="#6f7685"/>
  <path d="M72 247V254M84 249V255M96 250V256M108 250V256M122 250V256M136 250V256M148 250V256M160 249V255M172 247V254" ${line(1.4, '#8f96a4')}/>`
const POCKET = `<path d="M96 214H148L160 230V242C140 246 104 246 84 242V230Z" fill="#9aa1ae" stroke="${KNIT_EDGE}" stroke-width="1.6" stroke-linejoin="round"/><path d="M96 218L88 230M148 218L156 230" ${line(1.3, '#c9ced7')} stroke-dasharray="2.5 3"/>`

const foot = `<path d="M60 257C57 246 66 239 79 239S100 246 98 257Q96 260 79 260T60 257Z" fill="url(#yk-fur)" stroke="${FUR_EDGE}" stroke-width="2"/><path d="M73 251V257M85 251V257" ${line(1.8, FUR_EDGE)}/>`
const FEET = foot + mirror(foot)

const FLUFF = '#f8ece0'
const tailPart = (d: string, w: number) => `<path d="${d}" fill="none" stroke="${FUR_EDGE}" stroke-width="${w + 3.6}"/><path d="${d}" ${line(w, FLUFF)}/>`
const TAIL = `<g class="yk-tail-a">${tailPart('M166 246C190 253 211 244 213 224', 17)}<g class="yk-tail-b">${tailPart('M213 224C215 210 206 203 206 190', 16.5)}
  <g class="yk-tail-c"><circle cx="220" cy="172" r="9.8" fill="${FUR_EDGE}"/>${tailPart('M206 190C206 179 212 173 220 172', 16)}</g></g></g>`

const KNIT = '#adb3be'
const cuff = (d: string, w = 23) => limb(d, w, '#6f7685', '#555c69')
const toes = (x: number, y: number) => `<path d="M${x - 4} ${y}V${y + 5}M${x + 4} ${y}V${y + 5}" ${line(1.8, FUR_EDGE)}/>`

/** One paw rests in the hoodie pocket, which is drawn over it. */
const POCKET_ARM = limb('M164 188C181 204 182 228 148 232', 25, '#989fac', KNIT_EDGE)

const COIN = `<g class="yk-toss"><g class="yk-flip"><circle cx="26" cy="146" r="16" fill="url(#yk-coin)" stroke="#a86a06" stroke-width="1.8"/><circle cx="26" cy="146" r="11.5" ${line(1.4, '#b87808')}/>
  <path d="M22.5 154V138.500H27A4.6 4.6 0 0 1 27 147.700H22.500M18.5 141.500H34.500M18.5 144.900H34.5" ${line(2.2, '#8a5204')}/><path d="M14.5 140C16.5 135.5 20 133 24 132.5" ${line(2, '#fff6cf')}/></g></g>`
/** The other tosses a coin. The forearm turns at the elbow. */
const TOSS_ARM = `<path d="M80 188C74 204 62 220 46 212" ${line(27.4, KNIT_EDGE)}/>
  <g class="yk-arm">${limb('M46 212C34 206 30 197 29 187', 24, KNIT, KNIT_EDGE)}
    ${limb('M29 182L28 172', 17, '#fffaf4', FUR_EDGE)}<path d="M13 169C11 160 18 157 23 160C26 156 33 156 35 160C41 158 46 163 42 170C39 178 16 178 13 169Z" fill="#fffdf9" stroke="${FUR_EDGE}" stroke-width="2"/>
    <ellipse cx="28" cy="169" rx="6" ry="3.8" fill="#f0a49f"/>${cuff('M22 187L38 185', 9)}${COIN}</g>
  <path d="M80 188C74 204 62 220 46 212" ${line(24, KNIT)}/>`

const armsDown = `${limb('M80 190C74 210 88 230 104 238', 24, KNIT, KNIT_EDGE)}${limb('M164 190C170 210 156 230 140 238', 24, '#9aa1ae', KNIT_EDGE)}
  ${limb('M107 244V250', 19, '#fffaf4', FUR_EDGE)}${limb('M137 244V250', 19, '#fffaf4', FUR_EDGE)}${toes(107, 251)}${toes(137, 251)}${cuff('M98 239H115', 8)}${cuff('M129 239H146', 8)}`
/** Both paws hold the last coin close. */
const armsHold = `<g transform="translate(96 70)">${COIN}</g>${limb('M80 190C70 210 82 224 104 220', 24, KNIT, KNIT_EDGE)}${limb('M164 190C174 210 162 224 140 220', 24, '#9aa1ae', KNIT_EDGE)}
  ${limb('M107 219L111 218', 17, '#fffaf4', FUR_EDGE)}${limb('M137 219L133 218', 17, '#fffaf4', FUR_EDGE)}${cuff('M101 211L102 228', 8)}${cuff('M143 211L142 228', 8)}`

const HEARTS = `<g class="yk-hearts" fill="#e5484d" stroke="#fff" stroke-width="2.5" paint-order="stroke">${[[40, 74, 1], [206, 66, 0.8], [122, 34, 1.15]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="yk-heart" d="M0 9C-14-1-9-11-3-9.500C-1-9 0-7 0-6C0-7 1-9 3-9.500C9-11 14-1 0 9Z"/></g>`).join('')}</g>`

const svg = (mood: Mood, box: string, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="yk yk-${mood}">${DEFS}${content}${HEARTS}</svg>`
const SHADOW = '<ellipse class="yk-shadow" cx="122" cy="260" rx="82" ry="6" fill="#2a1408" opacity=".2"/>'

/** `under` is drawn beneath the pocket. */
const sitting = (mood: Mood, arms: string, under = '') =>
  svg(mood, '-4 4 244 262', `${SHADOW}${TAIL}<g class="yk-body">${HOOD_BACK}${TORSO}${under}${POCKET}${FEET}${arms}${COLLAR}${HOOD_FRONT}<g class="yk-nuzzle"><g class="yk-head"><g transform="translate(12.2 17) scale(.9)">${head(mood)}</g></g></g></g>`)

const ASLEEP = svg('asleep', '-4 58 244 208', `${SHADOW}
  <g class="yk-breath"><path d="M52 250C40 196 82 162 138 164C196 166 226 204 218 246C217 254 210 257 200 257H70C60 257 54 256 52 250Z" fill="url(#yk-knit)" stroke="${KNIT_EDGE}" stroke-width="1.8"/>
    <path d="M196 184C206 204 208 226 202 248M176 176C184 190 187 206 186 220" ${line(2, '#7b8290')} opacity=".55"/><path d="M96 166C130 158 160 176 160 206C160 232 134 246 112 246Z" fill="url(#yk-hood)" stroke="${KNIT_EDGE}" stroke-width="1.8"/></g>
  <path d="M212 236C216 256 186 259 150 256" ${line(20, FUR_EDGE)}/><path d="M212 236C216 256 186 259 150 256" ${line(17, '#fbf0e4')}/>
  ${limb('M44 252H66', 17, '#fffaf4', FUR_EDGE)}${limb('M92 253H116', 17, '#fffaf4', FUR_EDGE)}
  <g class="yk-nuzzle"><g class="yk-nod"><g transform="translate(-10 119) rotate(-5 122 160) scale(.84)">${head('asleep')}</g></g></g>
  <g class="yk-zzz" ${line(4, '#8b92a0')}><path d="M168 140H179L168 153H179"/><path d="M186 112H200L186 128H200"/><path d="M208 80H225L208 99H225"/></g>`)

export const catArt = (mood: Mood): string => {
  if (mood === 'asleep') return ASLEEP
  if (mood === 'happy') return sitting(mood, TOSS_ARM, POCKET_ARM)
  return sitting(mood, mood === 'worried' ? armsHold : armsDown)
}
