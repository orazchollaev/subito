import { toUrl } from '../paths.ts'
import type { Graph } from './graph.ts'

/** Turns changed files into messages for the browser, see client.ts. */
export function findUpdates(files: string[], root: string, graph: Graph): string[] {
  const version = Date.now()
  const updates = files.flatMap((file) => {
    const url = toUrl(file, root)
    const styles = graph.stylesFrom(file)
    if (url.endsWith('.css')) return styles.length ? styles : 'reload'
    return [...styles, ...(graph.change(url, version) ?? ['reload'])]
  })
  return updates.includes('reload') ? ['reload'] : [...new Set(updates)]
}
