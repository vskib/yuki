// Draws the app icons: a wallet with cat ears. Run with: npm run icons
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const CREAM = '#f3eee6'

/** `scale` sizes the mark inside the square. At 1 it fills about 60% of the width. */
const icon = (scale, radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${CREAM}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -252)">
    <path d="M104 214V122Q105 106 119 114L196 166H316L393 114Q407 106 408 122V350A46 46 0 0 1 362 396H150A46 46 0 0 1 104 350Z" fill="#1f2430"/>
    <path d="M412 246H318A36 36 0 0 0 318 318H412Z" fill="${CREAM}"/>
    <circle cx="322" cy="282" r="16" fill="#f47a14"/>
  </g>
</svg>
`
const png = (svg, size, file) => sharp(Buffer.from(svg), { density: 288 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${file}`)
const rounded = icon(1.12, 116)
await Promise.all([
  writeFile('public/favicon.svg', rounded),
  png(rounded, 192, 'icon-192.png'),
  png(rounded, 512, 'icon-512.png'),
  // Phones crop maskable icons, so the mark stays inside the central 80% circle.
  png(icon(0.9, 0), 512, 'icon-maskable-512.png'),
  png(icon(1.05, 0), 180, 'apple-touch-icon.png'),
])
