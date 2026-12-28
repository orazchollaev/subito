import type { BuildOptions } from 'esbuild'
import { join } from 'node:path'
import type { Project } from '../config.ts'
import { isFile } from '../paths.ts'
import { envDefines } from './env.ts'
import { stylesPlugin } from './styles.ts'
import { sveltePlugin } from './svelte.ts'
import { urlsPlugin } from './urls.ts'
import { vuePlugin } from './vue.ts'

/** Shared by the dev server and the build, so both understand the same files. The project's own plugins go first. */
export const esbuildOptions = (project: Project, production = false) => {
  const { root, jsx, plugins } = project
  return {
    absWorkingDir: root,
    format: 'esm',
    write: false,
    logLevel: 'silent',
    jsx: 'automatic',
    jsxImportSource: jsx,
    // Named here because esbuild does not look for it when a plugin finds the file.
    tsconfig: ['tsconfig.json', 'jsconfig.json'].map((name) => join(root, name)).find(isFile),
    define: envDefines(project, production),
    plugins: [...plugins, vuePlugin(project, production), sveltePlugin(root, production), stylesPlugin(root), urlsPlugin],
  } satisfies BuildOptions
}

/** For builds that include npm packages. */
export const packageOptions = (production = false) =>
  ({
    bundle: true,
    splitting: true,
    conditions: ['svelte', 'module'],
    define: {
      global: 'globalThis',
      'process.env.NODE_ENV': production ? '"production"' : '"development"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  }) satisfies BuildOptions
