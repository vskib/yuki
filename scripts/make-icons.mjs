// Draws the PNG icons from the mascot. Run with: npm run icons
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { catIcon } from '../src/ui/catArt.ts'

const png = (svg, size, file) => sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${file}`)
const rounded = catIcon(0.86, 116)
await Promise.all([
  writeFile('public/favicon.svg', rounded),
  png(rounded, 192, 'icon-192.png'),
  png(rounded, 512, 'icon-512.png'),
  // Phones crop maskable icons, so the cat stays inside the central 80% circle.
  png(catIcon(0.6, 0), 512, 'icon-maskable-512.png'),
  png(catIcon(0.76, 0), 180, 'apple-touch-icon.png'),
])
