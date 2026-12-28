import { init, parse } from 'es-module-lexer'
import { build } from 'esbuild'
import type { Project } from '../config.ts'
import type { Graph } from '../hmr/graph.ts'
import { applyAlias, isBare, isExternal, isScript, resolveFile, toUrl } from '../paths.ts'
import { depUrl } from './deps.ts'
import { esbuildOptions } from './esbuild.ts'

await init

/** A script file → JS the browser can run, with every import pointing at a URL we serve. */
export async function compileScript(file: string, project: Project, graph: Graph): Promise<string> {
  const { outputFiles } = await build({ ...esbuildOptions(project), entryPoints: [file], sourcemap: 'inline' })
  let code = outputFiles[0].text

  const imports: string[] = []
  // Last import first, so earlier positions stay valid.
  for (const imported of parse(code)[0].toReversed()) {
    const { specifier, start, end, type } = imported
    if (!specifier || (type === 'dynamic' && imported.glob)) continue
    const plainUrl = importUrl(specifier, file, project)
    if (!plainUrl) continue
    imports.push(plainUrl)
    let url = graph.versioned(plainUrl)
    // Tells the server to answer with a module instead of the file itself.
    if (!isScript(plainUrl)) url += url.includes('?') ? '&import' : '?import'
    // For import("x") the range includes the quotes, for import … from "x" it does not.
    code = code.slice(0, start) + (type === 'dynamic' ? JSON.stringify(url) : url) + code.slice(end)
  }

  const url = toUrl(file, project.root)
  const accepts = /import\.meta\.hot\??\.accept\(/.test(code)
  graph.update(url, imports, accepts)
  if (!accepts) return code
  // client.ts calls the function passed to accept() with the new version of this module,
  // and the one passed to dispose() just before it imports that version.
  // changedImports tells a Vue component that its script must run again. Vue files update themselves.
  const changedImports = imports.map((url) => graph.versioned(url)).filter((url) => /(?<!\.vue)\?t=/.test(url))
  const key = JSON.stringify(url)
  return `import.meta.hot = { accept(onUpdate) { (window.__subito_accept ??= {})[${key}] = onUpdate }, dispose(cleanup) { (window.__subito_dispose ??= {})[${key}] = cleanup }, changedImports: ${JSON.stringify(changedImports.join(' '))} }; ${code}`
}

/** Returns undefined for imports that stay as they are. */
function importUrl(specifier: string, importer: string, { root, alias }: Project): string | undefined {
  const path = applyAlias(specifier, alias)
  if (isExternal(path)) return
  if (isBare(path)) return depUrl(path)
  const file = resolveFile(path, importer, root)
  return file && toUrl(file, root)
}
