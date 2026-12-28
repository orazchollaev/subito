import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { watchFiles, watchFolders } from '../src/hmr/watch.ts'

/** Collects what a watcher reports until it has seen the given path. */
async function waitFor(seen: Set<string>, path: string) {
  for (let i = 0; i < 100 && !seen.has(path); i++) await wait(20)
  assert.ok(seen.has(path), `${path} in ${[...seen]}`)
}

function project() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'subito-')))
  for (const folder of ['src/deep', 'node_modules/pkg', 'dist']) mkdirSync(join(root, folder), { recursive: true })
  return { root, [Symbol.dispose]: () => rmSync(root, { recursive: true, maxRetries: 5 }) }
}

// Linux uses this one. It runs everywhere, so it is tested everywhere.
test('watches each folder, also new ones, but not packages or builds', async () => {
  using files = project()
  const seen = new Set<string>()
  const stop = watchFolders(files.root, (path) => seen.add(path))
  try {
    writeFileSync(join(files.root, 'src/deep/a.ts'), '1')
    await waitFor(seen, join('src', 'deep', 'a.ts'))

    mkdirSync(join(files.root, 'src/new/inner'), { recursive: true })
    writeFileSync(join(files.root, 'src/new/inner/b.ts'), '1')
    await waitFor(seen, join('src', 'new', 'inner', 'b.ts'))

    seen.clear()
    writeFileSync(join(files.root, 'src/new/inner/b.ts'), '2')
    await waitFor(seen, join('src', 'new', 'inner', 'b.ts'))

    writeFileSync(join(files.root, 'node_modules/pkg/index.js'), '1')
    writeFileSync(join(files.root, 'dist/index.html'), '1')
    writeFileSync(join(files.root, 'last.ts'), '1')
    await waitFor(seen, 'last.ts')
    assert.ok(![...seen].some((path) => /index\.(js|html)$/.test(path)), [...seen].join())
  } finally {
    stop()
  }
})

test('reports the files of a save, on this system', async () => {
  using files = project()
  const seen = new Set<string>()
  const stop = watchFiles(files.root, (changed) => changed.forEach((file) => seen.add(file)))
  try {
    writeFileSync(join(files.root, 'src/deep/a.ts'), '1')
    await waitFor(seen, join(files.root, 'src', 'deep', 'a.ts'))
    assert.ok(!seen.has(join(files.root, 'src')))
  } finally {
    stop()
  }
})
