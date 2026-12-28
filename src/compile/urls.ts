import type { Plugin } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

// Comments are matched first, so code inside them stays as it is.
const FILE_URL = /\/\/.*|\/\*[\s\S]*?\*\/|\bnew URL\(\s*(["'`])(\.{0,2}\/[^"'`$]*\.\w+)\1\s*,\s*import\.meta\.url\s*,?\s*\)/g

/**
 * Turns `new URL('./worker.ts', import.meta.url)` into an import, because esbuild does not follow it.
 * Only for bundles. In the dev server the browser asks for the file itself.
 */
export function importUrls(code: string): string {
  let imports = ''
  const result = code.replace(FILE_URL, (whole, _quote, path) => {
    if (!path) return whole
    const name = `__subito_url${imports.length}`
    // Not a default import: while looking for packages this is the worker itself, which exports nothing.
    imports += `import * as ${name} from ${JSON.stringify(path + '?url')};`
    return `new URL(${name}.default, import.meta.url)`
  })
  return imports + result
}

/** Does that for plain scripts. Vue and Svelte files do it after they are compiled. */
export const urlsPlugin: Plugin = {
  name: 'urls',
  setup({ initialOptions, onLoad }) {
    if (!initialOptions.bundle) return
    onLoad({ filter: /\.[cm]?[jt]sx?$/, namespace: 'file' }, async ({ path }) => {
      if (/[\\/]node_modules[\\/]/.test(path)) return
      const code = await readFile(path, 'utf8')
      if (!code.includes('import.meta.url')) return
      return { contents: importUrls(code), loader: extname(path).replace(/^\.[cm]?/, '') as 'js' | 'jsx' | 'ts' | 'tsx' }
    })
  },
}
