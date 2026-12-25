/** The streak badges: Yuki's head in the outfit it unlocks, in a frame of its own, over a ribbon with the days. */
import type { Badge } from "../core/badges";
import { catHead } from "./catArt";
import { GOLD, INK, ORANGE } from "./draw";

/** Frame, second color, and what is behind Yuki. */
type Colors = readonly [main: string, second: string, back: string];
const COLORS: Record<Badge["days"], Colors> = {
  3: ["#0e8074", "#ffc94d", "#c9f2ec"],
  7: ["#6a4bf0", "#b7dd2c", "#dcd4ff"],
  14: ["#d42a50", "#35e0d0", "#ffd3dc"],
  30: ["#28407f", GOLD, "#cbd8fb"],
  60: ["#2c67dc", ORANGE, "#222a55"],
  100: ["#c4203f", GOLD, "#ffe58a"],
};
const LOCKED: Colors = ["var(--c-well)", "var(--c-well)", "var(--c-card)"];
const LOCKED_LINE = "var(--c-lock)";

const shape = (d: string, fill: string, line: string, w = 6) =>
  `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/>`;
const ring = (r: number, fill: string, line: string, w = 6) =>
  `<circle cx="120" cy="122" r="${r}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
/** `n` corners around the middle. With two sizes they take turns, which makes a star. */
const corners = (n: number, r: number, inner = r) =>
  "M" +
  Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n,
      reach = i % 2 ? inner : r;
    return `${(120 + reach * Math.cos(angle)).toFixed(1)} ${(122 + reach * Math.sin(angle)).toFixed(1)}`;
  }).join("L") +
  "Z";
const petals = (fill: string, line: string, w: number) =>
  Array.from({ length: 14 }, (_, i) => {
    const angle = (i * 2 * Math.PI) / 14;
    return `<circle cx="${(120 + 84 * Math.cos(angle)).toFixed(1)}" cy="${(122 + 84 * Math.sin(angle)).toFixed(1)}" r="19" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
  }).join("");
const shield = (k: number) =>
  `M120 ${122 - 100 * k}C${120 + 30 * k} ${122 - 84 * k} ${120 + 66 * k} ${122 - 80 * k} ${120 + 94 * k} ${122 - 82 * k}C${120 + 100 * k} ${122 - 6 * k} ${120 + 84 * k} ${122 + 72 * k} 120 ${122 + 106 * k}C${120 - 84 * k} ${122 + 72 * k} ${120 - 100 * k} ${122 - 6 * k} ${120 - 94 * k} ${122 - 82 * k}C${120 - 66 * k} ${122 - 80 * k} ${120 - 30 * k} ${122 - 84 * k} 120 ${122 - 100 * k}Z`;
const orbit = (color: string, w: number) =>
  `<ellipse cx="120" cy="140" rx="112" ry="36" transform="rotate(-18 120 122)" fill="none" stroke="${color}" stroke-width="${w}"/>`;

const FRAMES: Record<Badge["days"], (colors: Colors, line: string) => string> =
  {
    3: ([main, , back], line) => ring(98, main, line) + ring(80, back, line, 4),
    7: ([main, , back], line) =>
      petals(main, line, 12) + petals(main, main, 0) + ring(80, back, line, 4),
    14: ([main, , back], line) =>
      shape(corners(6, 108), main, line, 8) +
      shape(corners(6, 88), back, line, 4),
    30: ([main, second, back], line) =>
      shape(shield(1.02), main, line) +
      shape(shield(0.94), second, "none", 0) +
      shape(shield(0.88), main, "none", 0) +
      shape(shield(0.8), back, line, 4),
    60: ([main, second, back], line) =>
      orbit(line, 20) +
      orbit(second, 9) +
      ring(94, main, line) +
      ring(80, back, line, 4),
    100: ([main, second, back], line) =>
      shape(corners(32, 114, 94), second, line) +
      ring(86, main, line, 4) +
      ring(76, back, line, 4),
  };
/** Where Yuki's head goes: size, and how far down. The helmet and the shield need a smaller one. */
const HEADS: Record<Badge["days"], readonly [number, number]> = {
  3: [0.3, 104],
  7: [0.3, 104],
  14: [0.3, 104],
  30: [0.285, 100],
  60: [0.255, 102],
  100: [0.29, 104],
};

const ribbon = (days: number, fill: string, line: string, text: string) =>
  shape(
    "M28 192L8 240L42 236L58 214ZM212 192L232 240L198 236L182 214Z",
    fill,
    line,
  ) +
  shape("M22 184Q120 206 218 184V226Q120 248 22 226Z", fill, line) +
  `<text x="120" y="229" text-anchor="middle" font-weight="800" font-size="33" fill="${text}">${days} days</text>`;
const LOCK = `<g transform="translate(120 112)"><circle r="27" fill="var(--c-card)" stroke="${LOCKED_LINE}" stroke-width="5"/><path d="M-7-2V-8A7 7 0 0 1 7-8V-2" fill="none" stroke="var(--c-soft)" stroke-width="4.5"/><rect x="-11" y="-3" width="22" height="16" rx="4" fill="var(--c-soft)"/></g>`;

/** One flat color for every part, so a locked badge shows only the outline of what is coming. */
const shadowOf = (drawing: string) =>
  drawing.replace(/(fill|stroke)="#[^"]*"/g, '$1="currentColor"');

export function badgeArt(
  { days, outfit, earnedOn }: Badge,
  id: string,
): string {
  const [size, y] = HEADS[days];
  const place = `transform="translate(${120 - 350 * size} ${y - 330 * size}) scale(${size})"`;
  const drawing = earnedOn
    ? FRAMES[days](COLORS[days], INK) +
      `<g ${place}>${catHead(outfit, id)}</g>` +
      ribbon(days, COLORS[days][0], INK, "#fff")
    : FRAMES[days](LOCKED, LOCKED_LINE) +
      `<g ${place} opacity=".16">${shadowOf(catHead(outfit, id))}</g>` +
      LOCK +
      ribbon(days, LOCKED[2], LOCKED_LINE, "var(--c-soft)");
  return `<svg class="yk yk-still" viewBox="0 0 240 250" xmlns="http://www.w3.org/2000/svg">${drawing}</svg>`;
}
