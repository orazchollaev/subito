import { existsSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const DIRECTIVE = /@(import|reference)\s+["']tailwindcss|@(tailwind|theme|apply|reference|utility|variant|custom-variant)\b/

/** node_modules is left out: packages ship finished CSS. */
export const usesTailwind = (css: string, file: string) => DIRECTIVE.test(css) && !/[\\/]node_modules[\\/]/.test(file)

/** Compiles Tailwind 4 with the version the project has installed. */
export async function compileTailwind(css: string, file: string, root: string): Promise<string> {
  const { compile, Features, Scanner } = await loadTailwind(root)
  const compiler = await compile(css, { base: dirname(file), shouldRewriteUrls: true, onDependency() {} })
  // A file with only @apply needs no class names from the project.
  if (!(compiler.features & Features.Utilities)) return compiler.build([])
  const whole = { base: root, pattern: '**/*' }
  const main = compiler.root === 'none' ? [] : [{ ...(compiler.root ?? whole), negated: false }]
  return compiler.build(new Scanner({ sources: [...main, ...compiler.sources] }).scan())
}

/** Projects have one of these, and each brings the two packages we need. */
const PACKAGES = ['@tailwindcss/node', '@tailwindcss/vite', '@tailwindcss/postcss', '@tailwindcss/cli']

async function loadTailwind(root: string) {
  const folders = createRequire(join(root, 'package.json')).resolve.paths('tailwindcss')!
  const found = PACKAGES.flatMap((name) => folders.map((folder) => join(folder, name, 'package.json'))).find(existsSync)
  if (!found) throw new Error('This CSS uses Tailwind 4. Install tailwindcss and @tailwindcss/postcss in your project.')
  const { resolve } = createRequire(realpathSync(found))
  const load = (name: string) => import(pathToFileURL(resolve(name)).href)
  const [{ compile, Features }, oxide] = await Promise.all([load('@tailwindcss/node'), load('@tailwindcss/oxide')])
  return { compile, Features, Scanner: oxide.Scanner ?? oxide.default.Scanner }
}
