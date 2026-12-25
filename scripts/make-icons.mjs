// Makes the app icons from scripts/logo.svg: Yuki peeking over a wallet. Run with: npm run icons
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const BACKGROUND = "#23252c";
const mark = (await readFile("scripts/logo.svg", "utf8")).replace(
  /^<svg[^>]*>|<\/svg>\s*$/g,
  "",
);

/** `scale` sizes the mark inside the square; 1 fills most of it. */
const icon = (
  scale,
  radius,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${BACKGROUND}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-262 -284)">${mark}</g>
</svg>
`;
const png = (svg, size, file) =>
  sharp(Buffer.from(svg), { density: 288 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(`public/${file}`);
const rounded = icon(0.96, 116);
await Promise.all([
  writeFile("public/favicon.svg", rounded),
  png(rounded, 192, "icon-192.png"),
  png(rounded, 512, "icon-512.png"),
  // Phones crop maskable icons, so the mark stays inside the central 80% circle.
  png(icon(0.68, 0), 512, "icon-maskable-512.png"),
  png(icon(0.92, 0), 180, "apple-touch-icon.png"),
]);
