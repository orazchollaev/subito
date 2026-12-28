import { readFile } from 'node:fs/promises'
import type { Deps } from '../compile/deps.ts'
import type { Project } from '../config.ts'
import { CLIENT, RELOAD } from '../hmr/client.ts'
import { isExternal, linksIn, resolveFile } from '../paths.ts'

/** Prepares the npm packages the page needs, then returns it with the HMR client added. */
export async function renderPage(file: string, project: Project, deps: Deps): Promise<string> {
  const html = await readFile(file, 'utf8')
  const entries = [...html.matchAll(/<script\b[^>]*>/gi)]
    .flatMap(([tag]) => linksIn(tag))
    .filter((src) => !isExternal(src))
    .map((src) => resolveFile(src, file, project.root))
    .filter((entry) => entry !== undefined)
  await deps.update(entries, project)
  return html + CLIENT
}

export const renderError = (message: string) =>
  `<pre>${message.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre>${RELOAD}`
