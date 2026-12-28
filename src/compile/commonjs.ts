import { init, parse } from 'cjs-module-lexer'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

await init()

/** Wraps a CommonJS file such as React in an ES module, so `import { useState } from 'react'` works. */
export async function commonJsWrapper(file: string): Promise<string> {
  const names = [...(await exportNames(file))].filter((name) => name !== 'default' && name !== '__esModule')
  const quoted = names.map((name) => JSON.stringify(name))
  return `const module = require(${JSON.stringify(file)})
export default module?.__esModule && 'default' in module ? module.default : module
const { ${quoted.map((name, i) => `${name}: _${i}`).join(', ')} } = module
export { ${quoted.map((name, i) => `_${i} as ${name}`).join(', ')} }`
}

async function exportNames(file: string, seen = new Set<string>()): Promise<Set<string>> {
  if (seen.has(file) || !/\.c?js$/.test(file)) return new Set()
  seen.add(file)
  const { exports, reexports } = parse(await readFile(file, 'utf8'))
  const names = new Set(exports)
  for (const path of reexports)
    for (const name of await exportNames(createRequire(file).resolve(path), seen)) names.add(name)
  return names
}
