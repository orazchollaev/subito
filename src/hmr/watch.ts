import { lstatSync, readdirSync, statSync, watch, type FSWatcher } from 'node:fs'
import { join } from 'node:path'

const isIgnored = (path: string) =>
  /^dist([\\/]|$)/.test(path) || /(^|[\\/])(node_modules|\.git)([\\/]|$)/.test(path)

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

  const onEvent = (path: string) => {
    if (isIgnored(path)) return
    changed.add(join(root, path))
    // Editors fire several events per save.
    clearTimeout(timer)
    timer = setTimeout(flush, 50)
  }

  const stop = process.platform === 'linux' ? watchFolders(root, onEvent) : watchTree(root, onEvent)
  return () => {
    clearTimeout(timer)
    stop()
  }
}

/** Windows and macOS can watch a whole tree at once. */
function watchTree(root: string, onEvent: (path: string) => void): () => void {
  const watcher = watch(root, { recursive: true }, (_event, name) => name && onEvent(name))
  return () => watcher.close()
}

/** Linux needs a watcher per folder. Node would add them for node_modules too, and those can run out. */
export function watchFolders(root: string, onEvent: (path: string) => void): () => void {
  const watchers = new Map<string, FSWatcher>()

  function add(folder: string, isNew: boolean) {
    if (isIgnored(folder)) return
    watchers.get(folder)?.close()
    const watcher = watch(join(root, folder), (event, name) => {
      if (!name) return
      const path = join(folder, name)
      onEvent(path)
      const isNewFolder = event === 'rename' && lstatSync(join(root, path), { throwIfNoEntry: false })?.isDirectory()
      if (isNewFolder) addIfPresent(path)
    })
    // The folder was deleted.
    watcher.on('error', () => watcher.close())
    watchers.set(folder, watcher)

    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = join(folder, entry.name)
      if (entry.isDirectory()) add(path, isNew)
      // Files can arrive before their new folder is watched.
      else if (isNew) onEvent(path)
    }
  }

  function addIfPresent(folder: string) {
    try {
      add(folder, true)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }

  add('', false)
  return () => watchers.forEach((watcher) => watcher.close())
}
