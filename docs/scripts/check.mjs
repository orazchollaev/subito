// Run after a build: every link must lead somewhere, and every page needs what search engines read.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(import.meta.dirname, '../dist')
const pages = readdirSync(dist, { recursive: true }).filter((name) => name.endsWith('.html')).map((name) => name.replaceAll('\\', '/'))
const read = (name) => readFileSync(join(dist, name), 'utf8')
const problems = []
const titles = new Set()

for (const name of pages) {
  const html = read(name)
  const url = new URL('/subito/' + name.replace(/index\.html$/, ''), 'https://site')
  const [, title] = html.match(/<title>(.*?)<\/title>/) ?? []
  if (!title || titles.has(title)) problems.push(`${name}: missing or repeated title`)
  titles.add(title)
  if ((html.match(/<h1\b/g) ?? []).length !== 1) problems.push(`${name}: needs one h1`)
  if (!/<meta name="description" content="[^"]+"/.test(html)) problems.push(`${name}: no description`)
  for (const [, link] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const { origin, pathname, hash } = new URL(link, url)
    if (origin !== url.origin) continue
    const file = pathname.replace(/^\/subito\//, '').replace(/(^|\/)$/, '$1index.html')
    if (!pathname.startsWith('/subito/') || !existsSync(join(dist, file))) problems.push(`${name}: broken link ${link}`)
    else if (hash && !read(file).includes(`id="${decodeURIComponent(hash.slice(1))}"`)) problems.push(`${name}: no such section ${link}`)
  }
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`${pages.length} pages checked, all links work`)
