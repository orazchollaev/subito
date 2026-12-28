import { dirname, extname, join } from 'node:path'
import { isExternal, isFile, isScript } from '../paths.ts'

export interface Reference {
  /** The attribute value as written in the page. */
  url: string
  file: string
  /** Module scripts and stylesheets are bundled, other files are copied. */
  bundled: boolean
}

const TAG = /<[a-z][^>]*>/gi
const ATTRIBUTE = /(\s(?:src|href|poster)=)(["'])([^"']+)\2/gi

/** Finds the project files a page uses. */
export function findReferences(html: string, page: string, root: string): Reference[] {
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))
    if (isModule(attributes) && /\bimport\b/.test(code))
      throw new Error(`${page}: move the inline script to a file. subito build cannot bundle imports in inline scripts.`)

  return [...html.matchAll(TAG)].flatMap(([tag]) =>
    [...tag.matchAll(ATTRIBUTE)].flatMap(([, , , url]) => {
      const path = decodeURI(url.replace(/[?#].*/, ''))
      if (!path || isExternal(url) || extname(path) === '.html') return []
      const file = [join(path.startsWith('/') ? root : dirname(page), path), join(root, 'public', path)].find(isFile)
      const script = /^<script\b/i.test(tag)
      if (script && !file) throw new Error(`${page}: cannot find ${url}`)
      if (!file) return []
      if (script && !isModule(tag) && !/\.m?js$/.test(file))
        throw new Error(`${page}: add type="module" to the script ${url}`)
      return { url, file, bundled: script ? isModule(tag) && isScript(file) : /\brel=["']?stylesheet/i.test(tag) }
    }),
  )
}

const isModule = (attributes: string) => /\btype=["']?module\b/i.test(attributes)

/** Points the page at the built files and adds the stylesheets that its scripts import. */
export function rewritePage(html: string, urls: Map<string, string>, stylesheets: string[]): string {
  const page = html.replace(TAG, (tag) =>
    tag.replace(ATTRIBUTE, (whole, name, quote, url) => {
      const built = urls.get(url)
      return built ? name + quote + built + quote : whole
    }),
  )
  const links = stylesheets.map((url) => `<link rel="stylesheet" href="${url}" />\n`).join('')
  const position = page.search(/<\/head>|<body\b|<script\b/i)
  return position < 0 ? links + page : page.slice(0, position) + links + page.slice(position)
}
