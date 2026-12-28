import { build, type BuildOptions, type Plugin } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import type { Project } from '../config.ts'
import { applyAlias, isInside, resolveFile, toUrl } from '../paths.ts'
import { compileTailwind, usesTailwind } from './tailwind.ts'

const styles = new Map<string, string>()

/** For builds: code that imports the styles of a component, so esbuild puts them in a CSS file. */
export function importStyles(component: string, css: string): string {
  styles.set(component, css)
  return `import ${JSON.stringify(component + '?styles')}`
}

/** Loads CSS files and the styles of components. */
export const stylesPlugin = (root: string, onTailwind?: () => void): Plugin => ({
  name: 'styles',
  setup({ onResolve, onLoad }) {
    const load = async (css: string, file: string) => {
      const tailwind = usesTailwind(css, file)
      if (tailwind) onTailwind?.()
      const contents = tailwind ? await compileTailwind(css, file, root) : css
      return { contents, loader: 'css' as const, resolveDir: dirname(file) }
    }
    onResolve({ filter: /\?styles$/ }, ({ path }) => ({ path: path.slice(0, -'?styles'.length), namespace: 'styles' }))
    onLoad({ filter: /.*/, namespace: 'styles' }, ({ path }) => load(styles.get(path)!, path))
    onLoad({ filter: /\.css$/, namespace: 'file' }, async ({ path }) => load(await readFile(path, 'utf8'), path))
  },
})

export interface Stylesheet {
  code: string
  /** The files it was made from, or 'all' for Tailwind, which reads the whole project. */
  sources: string[] | 'all'
}

/** For the dev server: a stylesheet with everything it imports. `css` replaces the content of the file. */
export async function compileStyles(file: string, project: Project, css?: string): Promise<Stylesheet> {
  const { root } = project
  let tailwind = false
  const contents = css && usesTailwind(css, file) ? await compileTailwind(css, file, root) : css
  const input: BuildOptions = contents
    ? { stdin: { contents, loader: 'css', resolveDir: dirname(file), sourcefile: file } }
    : { entryPoints: [file] }
  const { outputFiles, metafile } = await build({
    ...input,
    absWorkingDir: root,
    bundle: true,
    write: false,
    metafile: true,
    logLevel: 'silent',
    outdir: root,
    sourcemap: css ? false : 'inline',
    plugins: [projectUrls(project), stylesPlugin(root, () => (tailwind = true))],
  })
  const sources = Object.keys(metafile.inputs).map((path) => resolve(root, path))
  return { code: outputFiles[0].text, sources: tailwind ? 'all' : sources }
}

/** Points url() at the dev server. Files of packages, such as fonts, go into the stylesheet itself. */
const projectUrls = ({ root, alias }: Project): Plugin => ({
  name: 'project-urls',
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /.*/ }, ({ path: specifier, kind, resolveDir }) => {
      if (kind !== 'url-token' && kind !== 'import-rule') return
      const path = applyAlias(specifier, alias)
      const file = resolveFile(path, join(resolveDir, 'styles.css'), root)
      if (kind === 'import-rule') return path.startsWith('/') && file ? { path: file } : undefined
      if (path.startsWith('/')) return { path, external: true }
      if (file && isInside(root, file)) return { path: toUrl(file, root), external: true }
    })
    onLoad({ filter: /.*/, namespace: 'file' }, async ({ path }) =>
      path.endsWith('.css') ? undefined : { contents: await readFile(path), loader: 'dataurl' },
    )
  },
})
