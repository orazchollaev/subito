import type { Plugin } from 'esbuild'
import { existsSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export interface Config {
  port: number
  /** false: only this computer. true: every device on your network. A string: only that address. */
  host: boolean | string
  /** Import shortcuts, relative to the project folder: { '@': 'src' }. */
  alias: Record<string, string>
  /** The package JSX compiles to, unless tsconfig.json says otherwise. */
  jsx: string
  /** Where the built site lives: '/' or a folder such as '/my-app/'. */
  base: string
  /** esbuild plugins, for file types and frameworks that Subito does not know. */
  plugins: Plugin[]
}

export interface Project extends Config {
  root: string
}

export const defaults: Config = { port: 3000, host: false, alias: {}, jsx: 'react', base: '/', plugins: [] }

/** Combines defaults, subito.config.ts from the project folder and command line flags. */
export async function loadProject(folder: string, flags: Partial<Config> = {}): Promise<Project> {
  // esbuild reports real paths, so a linked folder (/tmp on macOS is one) must be resolved first.
  const root = realpathSync(folder)
  const file = join(root, 'subito.config.ts')
  const config = existsSync(file) ? (await import(pathToFileURL(file).href)).default : {}
  const unknown = Object.keys(config).filter((key) => !(key in defaults))
  if (unknown.length) throw new Error(`Unknown option in subito.config.ts: ${unknown.join(', ')}`)
  const project: Project = { ...defaults, ...config, ...flags, root }
  if (!/^\/(.*\/)?$/.test(project.base)) throw new Error(`base must start and end with "/", not ${project.base}`)
  return project
}
