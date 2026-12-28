import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import type { Project } from '../config.ts'

/** Other variables stay out of the browser, because .env files also hold secrets. */
const PUBLIC = /^(SUBITO|VITE)_\w+$/

/** What replaces import.meta.env in the code. Read again for every compile, so a saved .env works at once. */
export function envDefines({ root, base }: Project, production: boolean): Record<string, string> {
  const mode = production ? 'production' : 'development'
  const files = ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`].map((name) => join(root, name))
  const variables = Object.assign({}, ...files.filter(existsSync).map((file) => parseEnv(readFileSync(file, 'utf8'))), process.env)
  const env = {
    ...Object.fromEntries(Object.entries(variables).filter(([name]) => PUBLIC.test(name))),
    MODE: mode,
    DEV: !production,
    PROD: production,
    BASE_URL: production ? base : '/',
  }
  // One entry per name lets esbuild drop code behind `if (import.meta.env.DEV)`.
  const single = Object.entries(env).map(([name, value]) => [`import.meta.env.${name}`, JSON.stringify(value)])
  return { 'import.meta.env': JSON.stringify(env), ...Object.fromEntries(single) }
}
