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

export const toUrl = (file: string, root: string) => '/' + relative(root, file).split(sep).join('/')
