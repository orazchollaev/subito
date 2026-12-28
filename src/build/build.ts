import { build, type Metafile, type Plugin } from 'esbuild'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'
import { esbuildOptions, packageOptions } from '../compile/esbuild.ts'
import type { Project } from '../config.ts'
import { applyAlias, isExternal, isScript, resolveFile, toUrl } from '../paths.ts'
import { findReferences, rewritePage } from './html.ts'

/** Writes everything a static host needs to dist/. Returns the size of each built file. */
export async function buildProject(project: Project): Promise<Map<string, number>> {
  const { root, base } = project
  const dist = join(root, 'dist')
  if (existsSync(dist) && !existsSync(join(dist, 'index.html')))
    throw new Error(`${dist} does not look like a build. Move or delete it first.`)

  const pages = readdirSync(root)
    .filter((name) => name.endsWith('.html'))
    .map((name) => {
      const html = readFileSync(join(root, name), 'utf8')
      return { name, html, references: findReferences(html, join(root, name), root) }
    })
  if (!pages.length) throw new Error(`No .html file in ${root}`)

  const bundled = pages.flatMap(({ references }) => references.filter((reference) => reference.bundled))
  const { files, outputs } = await bundle([...new Set(bundled.map(({ file }) => file))], project)

  const publicFolder = join(root, 'public')
  for (const { name, html, references } of pages) {
    const urls = new Map<string, string>()
    const stylesheets = new Set<string>()
    for (const { url, file, bundled } of references) {
      if (bundled) {
        const output = Object.keys(outputs).find((path) => isEntry(outputs[path], file, root))!
        urls.set(url, base + fromDist(output))
        for (const css of stylesheetsOf(output, outputs)) stylesheets.add(base + fromDist(css))
      } else if (file.startsWith(publicFolder + sep)) {
        urls.set(url, base + toUrl(file, publicFolder).slice(1))
      } else {
        const content = readFileSync(file)
        const copy = `assets/${basename(file, extname(file))}-${hash(content)}${extname(file)}`
        files.set(copy, content)
        urls.set(url, base + copy)
      }
    }
    files.set(name, Buffer.from(rewritePage(html, urls, [...stylesheets])))
  }

  // Nothing is touched until everything has compiled.
  rmSync(dist, { recursive: true, force: true })
  mkdirSync(dist)
  if (existsSync(publicFolder)) cpSync(publicFolder, dist, { recursive: true })
  for (const [path, content] of files) {
    mkdirSync(dirname(join(dist, path)), { recursive: true })
    writeFileSync(join(dist, path), content)
  }
  return new Map([...files].map(([path, content]) => [path, content.length]))
}

const hash = (content: Buffer) => createHash('sha256').update(content).digest('hex').slice(0, 8)
const fromDist = (output: string) => output.replace(/^dist\//, '')

async function bundle(entryPoints: string[], project: Project) {
  const { root, base } = project
  const options = esbuildOptions(project, true)
  const shared = packageOptions(true)
  const { outputFiles, metafile } = await build({
    ...options,
    ...shared,
    define: { ...shared.define, 'import.meta.hot': 'undefined' },
    entryPoints,
    outdir: 'dist',
    entryNames: 'assets/[name]-[hash]',
    chunkNames: 'assets/[name]-[hash]',
    assetNames: 'assets/[name]-[hash]',
    publicPath: base,
    minify: true,
    target: 'es2022',
    metafile: true,
    plugins: [projectFiles(project), ...options.plugins],
  })
  const files = new Map<string, Uint8Array>()
  for (const { path, contents } of outputFiles) files.set(toUrl(path, join(root, 'dist')).slice(1), contents)
  return { files, outputs: metafile.outputs }
}

/** Resolves aliases and paths from the root like the dev server does, and gives every asset a URL. */
const projectFiles = ({ root, alias }: Project): Plugin => ({
  name: 'project-files',
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /.*/ }, ({ path: specifier, kind, importer }) => {
      if (kind === 'entry-point' || importer.includes(`${sep}node_modules${sep}`)) return
      const path = applyAlias(specifier, alias)
      if (!path.startsWith('/') || isExternal(path)) return
      const file = resolveFile(path, importer, root)
      if (file) return { path: file }
      if (kind === 'url-token') return { external: true }
    })
    onLoad({ filter: /\.\w+$/, namespace: 'file' }, ({ path }) => {
      if (isScript(path) || /\.(css|json)$/.test(path)) return
      return { contents: readFileSync(path), loader: 'file' }
    })
  },
})

const isEntry = ({ entryPoint }: Metafile['outputs'][string], file: string, root: string) =>
  entryPoint !== undefined && resolve(root, entryPoint) === file

/** The CSS of a script and of everything it loads, also later with import(). */
function stylesheetsOf(output: string, outputs: Metafile['outputs'], seen = new Set<string>()): string[] {
  if (seen.has(output) || !outputs[output]) return []
  seen.add(output)
  const { cssBundle, imports } = outputs[output]
  return [...(cssBundle ? [cssBundle] : []), ...imports.flatMap(({ path }) => stylesheetsOf(path, outputs, seen))]
}
