import { statSync, watch } from 'node:fs'
import { join } from 'node:path'

/** Calls onChange with the files of each save. Returns a function that stops watching. */
export function watchFiles(root: string, onChange: (files: string[]) => void): () => void {
  const changed = new Set<string>()
  let timer: NodeJS.Timeout | undefined

  function flush() {
    // Windows also reports the parent folder of a changed file.
    const files = [...changed].filter((file) => !statSync(file, { throwIfNoEntry: false })?.isDirectory())
    changed.clear()
    onChange(files)
  }

  const watcher = watch(root, { recursive: true }, (_event, name) => {
    if (!name || /^dist([\\/]|$)/.test(name) || /(^|[\\/])(node_modules|\.git)([\\/]|$)/.test(name)) return
    changed.add(join(root, name))
    // Editors fire several events per save.
    clearTimeout(timer)
    timer = setTimeout(flush, 50)
  })

  return () => {
    clearTimeout(timer)
    watcher.close()
  }
}
