import { statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

const SUFFIXES = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', '/index.jsx']

/** Files that become JS. Everything else is an asset. */
export const isScript = (path: string) => /\.([cm]?[jt]sx?|vue|svelte)$/.test(path)
export const isFile = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false

export const isExternal = (specifier: string) => /^([a-z]+:|\/\/)/i.test(specifier)
export const isBare = (specifier: string) => !isExternal(specifier) && !/^[./]/.test(specifier)

/** "@/app" → "/src/app" for the alias { '@': 'src' }. */
export function applyAlias(specifier: string, alias: Record<string, string>): string {
  const name = Object.keys(alias).find((key) => specifier === key || specifier.startsWith(key + '/'))
  return name === undefined ? specifier : join('/', alias[name], specifier.slice(name.length)).split(sep).join('/')
}

/** "./app" or "/src/app" → the real file on disk. */
export function resolveFile(specifier: string, importer: string, root: string): string | undefined {
  const bases = specifier.startsWith('/')
    ? [join(root, specifier), join(root, 'public', specifier)]
    : [resolve(dirname(importer), specifier)]
  return bases.flatMap((base) => SUFFIXES.map((suffix) => base + suffix)).find(isFile)
}

/** Whether a file belongs to the project itself, not to a package. */
export const isInside = (root: string, file: string) => !/^\.\.([\\/]|$)|^[a-z]:|(^|[\\/])node_modules[\\/]/i.test(relative(root, file))

/** src="…", href='…' or poster=… in a tag, with the value in `double`, `single` or `bare`. */
export const LINK = /(\s(?:src|href|poster)\s*=\s*)(?:"(?<double>[^"]+)"|'(?<single>[^']+)'|(?<bare>[^\s"'>]+))/gi
export const linksIn = (tag: string) =>
  [...tag.matchAll(LINK)].map(({ groups }) => (groups!.double ?? groups!.single ?? groups!.bare) as string)

export const toUrl = (file: string, root: string) => '/' + relative(root, file).split(sep).join('/')
