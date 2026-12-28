import type { Plugin } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import type * as Compiler from 'vue/compiler-sfc'
import { toUrl } from '../paths.ts'
import { importStyles } from './styles.ts'

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 8)

/** Lets esbuild load .vue files. The compiler comes from the project, so it matches its Vue version. */
export const vuePlugin = (root: string, production: boolean): Plugin => ({
  name: 'vue',
  setup({ onLoad }) {
    onLoad({ filter: /\.vue$/, namespace: 'file' }, async ({ path }) => {
      const source = await readFile(path, 'utf8')
      const compiler: typeof Compiler = createRequire(join(root, 'package.json'))('vue/compiler-sfc')
      try {
        return compileVue(compiler, source, path, hash(toUrl(path, root)), production)
      } catch (error) {
        const { message, loc } = error as Compiler.CompilerError
        const location = loc?.start && { file: path, line: loc.start.line, column: loc.start.column - 1 }
        return { errors: [{ text: message, location }] }
      }
    })
  },
})

function compileVue(compiler: typeof Compiler, source: string, filename: string, id: string, isProd: boolean) {
  const { descriptor, errors } = compiler.parse(source, { filename })
  if (errors.length) throw errors[0]
  const { template, styles } = descriptor
  const lang = (descriptor.scriptSetup ?? descriptor.script)?.lang

  if ([template, descriptor.script, descriptor.scriptSetup, ...styles].some((block) => block?.src))
    throw new Error('subito does not support src="…" on Vue blocks')
  if (styles.some((style) => style.module || (style.lang && style.lang !== 'css')))
    throw new Error('subito supports only plain and scoped CSS in <style>')

  const script =
    descriptor.script || descriptor.scriptSetup
      ? compiler.compileScript(descriptor, { id, isProd, genDefaultAs: '__sfc' })
      : undefined
  const scriptCode = script?.content ?? 'const __sfc = {}'

  let templateCode = ''
  if (template) {
    const result = compiler.compileTemplate({
      source: template.content,
      ast: template.ast,
      filename,
      id,
      scoped: styles.some((style) => style.scoped),
      slotted: descriptor.slotted,
      isProd,
      compilerOptions: {
        bindingMetadata: script?.bindings,
        expressionPlugins: lang?.startsWith('ts') ? ['typescript'] : [],
      },
    })
    if (result.errors.length) throw result.errors[0]
    templateCode = result.code.replace('export function render(', 'function __render(') + '\n__sfc.render = __render'
  }

  const css = styles.map((style) => {
    const result = compiler.compileStyle({ source: style.content, filename, id, isProd, scoped: style.scoped })
    if (result.errors.length) throw result.errors[0]
    return result.code
  })

  const contents = `import 'vue'
${scriptCode}
${templateCode}
${styles.some((style) => style.scoped) ? `__sfc.__scopeId = 'data-v-${id}'` : ''}
${isProd ? `${importStyles(filename, css.join('\n'))}\nexport default __sfc` : hotUpdate(id, hash(scriptCode), css.join('\n'))}`
  return { contents, loader: (lang ?? 'js') as 'js' | 'jsx' | 'ts' | 'tsx' }
}

/**
 * The first version of a component stays the only one: Vue updates it in place when the file runs again.
 * If only the template or style changed, rerender() keeps the state. Otherwise reload() mounts it again.
 */
const hotUpdate = (id: string, scriptHash: string, css: string) => `
const __style = document.getElementById('subito-${id}') ??
  document.head.appendChild(Object.assign(document.createElement('style'), { id: 'subito-${id}' }))
__style.textContent = ${JSON.stringify(css)}

import.meta.hot.accept()
__sfc.__hmrId = '${id}'
const __components = (window.__subito_vue ??= {})
const __live = (__components['${id}'] ??= { component: __sfc })
const __script = '${scriptHash} ' + import.meta.hot.changedImports
if (__live.component === __sfc) __VUE_HMR_RUNTIME__.createRecord('${id}', __sfc)
else if (__live.script === __script) __VUE_HMR_RUNTIME__.rerender('${id}', __sfc.render)
else __VUE_HMR_RUNTIME__.reload('${id}', __sfc)
__live.script = __script
export default __live.component
`
