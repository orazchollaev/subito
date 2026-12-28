import { init, parse } from 'es-module-lexer'
import { build, type Plugin } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { dirname, relative, sep } from 'node:path'
import type { Project } from '../config.ts'
import { applyAlias, isBare, isExternal, isScript, resolveFile } from '../paths.ts'
import { commonJsWrapper } from './commonjs.ts'
import { esbuildOptions, packageOptions } from './esbuild.ts'

await init

export const depUrl = (name: string) => `/@dep/${name}${name.endsWith('.css') ? '.css' : '.js'}`

/** The npm packages of the app, bundled in memory. */
export class Deps {
  #names: string[] = []
  #files = new Map<string, string>()

  get(url: string): string | undefined {
    return this.#files.get(url)
  }

  /** Bundles again if the app started or stopped using a package. */
  async update(entryPoints: string[], project: Project) {
    const names = await scanDeps(entryPoints, project)
    if (names.join() === this.#names.join()) return
    this.#files = await bundleDeps(names, project)
    this.#names = names
  }
}

/** Walks the app's imports and returns the npm packages it uses. */
async function scanDeps(entryPoints: string[], project: Project): Promise<string[]> {
  const { root, alias } = project
  const deps = new Set<string>()
  const collect: Plugin = {
    name: 'collect-deps',
    setup({ onResolve }) {
      onResolve({ filter: /.*/ }, ({ path: specifier, kind, importer }) => {
        if (kind === 'entry-point') return
        specifier = specifier.replace(/\?url$/, '') // a worker, see urls.ts
        const path = applyAlias(specifier, alias)
        if (isBare(path)) deps.add(path)
        if (isBare(path) || isExternal(path)) return { external: true }
        const file = resolveFile(path, importer, root)
        return file && !isScript(file) ? { external: true } : { path: file }
      })
    },
  }
  const options = esbuildOptions(project)
  await build({ ...options, entryPoints, bundle: true, outdir: root, plugins: [collect, ...options.plugins] })
  return [...deps].sort()
}

/** Bundles all packages together, so code they share (e.g. preact) is loaded only once. */
async function bundleDeps(names: string[], project: Project): Promise<Map<string, string>> {
  const { root } = project
  const options = esbuildOptions(project)
  const shared = packageOptions()
  const { outputFiles } = await build({
    ...options,
    ...shared,
    define: { ...options.define, ...shared.define },
    entryPoints: Object.fromEntries(names.map((name) => [name, name])),
    outdir: root,
    plugins: [wrapCommonJs(root), ...options.plugins],
    loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.ttf': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl' },
  })
  return new Map(outputFiles.map((file) => [`/@dep/${relative(root, file.path).split(sep).join('/')}`, file.text]))
}

const wrapCommonJs = (root: string): Plugin => ({
  name: 'wrap-commonjs',
  setup({ onResolve, onLoad, resolve }) {
    onResolve({ filter: /.*/ }, async ({ path: name, kind }) => {
      if (kind !== 'entry-point') return
      const { path, errors } = await resolve(name, { kind: 'import-statement', resolveDir: root })
      if (errors.length) return { errors }
      const isCommonJs = /\.c?js$/.test(path) && !parse(await readFile(path, 'utf8'))[3]
      return { path, namespace: isCommonJs ? 'commonjs' : 'file' }
    })
    onLoad({ filter: /.*/, namespace: 'commonjs' }, async ({ path }) => ({
      contents: await commonJsWrapper(path),
      resolveDir: dirname(path),
    }))
  },
})
