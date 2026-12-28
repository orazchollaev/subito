// Draws every logo file from one star and a few outlined words. Run with: pnpm -C docs brand
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const repository = join(import.meta.dirname, '../..')
// Sora Bold as shapes, so that no font is needed. The first word starts at its top, the others on their baseline.
const words = JSON.parse(readFileSync(new URL('wordmark.json', import.meta.url), 'utf8'))
const INK = '#15171f', WHITE = '#ffffff', LIME = '#c6ff3d', LEAF = '#5fc400' // lime is too light for white backgrounds

const svg = (width, height, content, label = 'Subito') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}">${content}</svg>\n`
const at = (x, y, scale, content) => `<g transform="translate(${+x.toFixed(2)} ${+y.toFixed(2)}) scale(${+scale.toFixed(4)})">${content}</g>`
const word = (color, name = 'subito') => `<path fill="${color}" d="${words[name].path}"/>`

/** Four blades in a 64 × 64 square. One of them has just changed. */
const star = (color, changed, { turn = 14, blade = 'M32 28.5L23.5 20L32 .5L40.5 20Z' } = {}) =>
  [changed, color, color, color].map((c, i) => `<path transform="rotate(${turn + i * 90} 32 32)" d="${blade}" fill="${c}"/>`).join('')
const tile = (background, color, changed) => `<rect width="64" height="64" rx="14" fill="${background}"/>${at(7.5, 7.5, 49 / 64, star(color, changed))}`

const { width, height } = words.subito
const logo = (color, changed) => at(0, 0, 1, star(color, changed)) + at(75, 11.5, 42 / height, word(color))
const logoWidth = Math.ceil(75 + (width * 42) / height)
const stacked = (color, changed) => {
  const w = Math.ceil((width * 46) / height)
  return svg(w, 158, at((w - 96) / 2, 0, 1.5, star(color, changed)) + at(0, 110, 46 / height, word(color)))
}

/** The big star runs out of the picture on the right. */
const poster = (w, h, scale) =>
  svg(w, h, `<rect width="${w}" height="${h}" fill="${INK}"/>${at(w - h * 1.02, -h * 0.2, (h * 1.4) / 64, star('#20232e', LIME))}` +
    at(h * 0.13, h * 0.15, scale, logo(WHITE, LIME)) +
    at(h * 0.14, h * 0.75, scale * 0.26, word(WHITE, 'line1')) + at(h * 0.14, h * 0.75 + scale * 34, scale * 0.26, word(WHITE, 'line2')))

function badge() {
  const small = 0.15, start = 36 + words.madeWith.width * small + 6, big = 14 / height
  const total = Math.ceil(start + width * big + 12)
  return svg(total, 32, `<rect width="${total}" height="32" rx="7" fill="${INK}"/>${at(6, 4, 24 / 64, star(WHITE, LIME))}` +
    at(36, 21.6, small, word(WHITE, 'madeWith')) + at(start, 7.8, big, word(LIME)), 'Made with Subito')
}

function pattern() {
  const stars = []
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 6; x++)
      stars.push(at(x * 80 + (y % 2) * 40 + 15, y * 75 + 12, 50 / 64, star(INK, (x * 3 + y * 5) % 7 === 2 ? WHITE : INK, { turn: 14 + ((x + y) % 4) * 22 })))
  // The odd rows end where the next copy begins.
  return svg(480, 300, `<rect width="480" height="300" fill="${LIME}"/>${stars.join('')}${[1, 3].map((y) => at(-25, y * 75 + 12, 50 / 64, star(INK, INK, { turn: 14 + ((5 + y) % 4) * 22 }))).join('')}`)
}

// Wider gaps for 16 pixels, and it follows the light or dark tabs of the browser.
const favicon = svg(64, 64,
  `<style>path{fill:${INK}}path:first-of-type{fill:${LEAF}}@media(prefers-color-scheme:dark){path{fill:${WHITE}}path:first-of-type{fill:${LIME}}}</style>` +
    star(INK, LEAF, { blade: 'M32 27L22 17L32 -1L42 17Z' }))

const icon = svg(64, 64, tile(INK, WHITE, LIME))
const files = {
  'icon.svg': icon,
  'icon-lime.svg': svg(64, 64, tile(LIME, INK, WHITE)),
  'star.svg': svg(64, 64, star(INK, LEAF)),
  'star-reversed.svg': svg(64, 64, star(WHITE, LIME)),
  'logo.svg': svg(logoWidth, 64, logo(INK, LEAF)),
  'logo-reversed.svg': svg(logoWidth, 64, logo(WHITE, LIME)),
  'stacked.svg': stacked(INK, LEAF),
  'stacked-reversed.svg': stacked(WHITE, LIME),
  'wordmark.svg': svg(width, height, word(INK)),
  'wordmark-reversed.svg': svg(width, height, word(WHITE)),
  'badge.svg': badge(),
  'banner.svg': poster(1280, 400, 1.6),
  'pattern.svg': pattern(),
}

const write = (path, content) => {
  const file = join(repository, path)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, content)
}
for (const [name, content] of Object.entries(files)) write(`docs/public/brand/${name}`, content)
write('docs/public/brand/icon-512.png', await sharp(Buffer.from(icon), { density: 576 }).resize(512).png().toBuffer())
write('docs/public/social.png', await sharp(Buffer.from(poster(1200, 630, 2.3))).png().toBuffer())
write('docs/public/icon.svg', favicon)

// The playgrounds, and so the templates of create-subito, carry their own copies.
for (const name of ['playground', 'playground-react', 'playground-vue', 'playground-svelte', 'playground-vanilla']) {
  write(`${name}/public/icon.svg`, favicon)
  write(`${name}/src/logo.svg`, files['logo.svg'])
}
