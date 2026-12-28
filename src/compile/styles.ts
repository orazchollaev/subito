import type { Plugin } from 'esbuild'
import { dirname } from 'node:path'

const styles = new Map<string, string>()

/** For builds: code that imports the styles of a component, so esbuild puts them in a CSS file. */
export function importStyles(component: string, css: string): string {
  styles.set(component, css)
  return `import ${JSON.stringify(component + '?styles')}`
}

export const stylesPlugin: Plugin = {
  name: 'component-styles',
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /\?styles$/ }, ({ path }) => ({ path: path.slice(0, -'?styles'.length), namespace: 'styles' }))
    onLoad({ filter: /.*/, namespace: 'styles' }, ({ path }) => ({
      contents: styles.get(path),
      loader: 'css',
      resolveDir: dirname(path),
    }))
  },
}
