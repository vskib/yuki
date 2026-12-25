/** The shared pieces of Yuki's drawings: colors, and shapes with bold black lines. */
export const COAT = "#c9ced6",
  INK = "#1c1a1e",
  ORANGE = "#f47a14",
  SHADE = "#a7aeba",
  SHOE = "#f3f1ec",
  GOLD = "#ffc91f";

/** Fill, line, or both. */
export const f = (d: string, color: string) =>
  `<path d="${d}" fill="${color}"/>`;
export const l = (d: string, w = 11, color = INK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const fl = (d: string, color: string, w = 11) => f(d, color) + l(d, w);
export const at = (
  x: number,
  y: number,
  angle: number,
  scale: number | string,
  content: string,
) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${content}</g>`;
