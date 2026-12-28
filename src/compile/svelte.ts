import { transform, type Plugin } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import type * as Compiler from 'svelte/compiler'
import { importStyles } from './styles.ts'
import { importUrls } from './urls.ts'

/** Lets esbuild load .svelte, .svelte.js and .svelte.ts files, with the compiler of the project. */
export const sveltePlugin = (root: string, production: boolean): Plugin => ({
  name: 'svelte',
  setup({ initialOptions, onLoad }) {
    const finish = (js: string) => (initialOptions.bundle ? importUrls(js) : js)
    onLoad({ filter: /\.svelte(\.[jt]s)?$/, namespace: 'file' }, async ({ path }) => {
      const source = await readFile(path, 'utf8')
      const compiler: typeof Compiler = createRequire(join(root, 'package.json'))('svelte/compiler')
      const options = { filename: path, dev: !production }
      try {
        if (!path.endsWith('.svelte')) {
          const code = path.endsWith('.ts') ? await stripTypes(source) : source
          return { contents: finish(compiler.compileModule(code, options).js.code) }
        }
        if (!production)
          return { contents: finish(compiler.compile(source, { ...options, css: 'injected', hmr: true }).js.code) }
        const { js, css } = compiler.compile(source, { ...options, css: 'external' })
        return { contents: (css ? importStyles(path, css.code) + '\n' : '') + finish(js.code) }
      } catch (error) {
        const { message, start } = error as Error & { start?: { line: number; column: number } }
        return { errors: [{ text: message, location: start && { file: path, ...start } }] }
      }
    })
  },
})

const stripTypes = async (source: string) =>
  (await transform(source, { loader: 'ts', tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } } })).code
