import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { compileScript } from '../src/compile/script.ts'
import { loadProject } from '../src/config.ts'
import { CLIENT } from '../src/hmr/client.ts'
import { Graph } from '../src/hmr/graph.ts'

test('runs the dispose() function once, before the new version of its file', async () => {
  // compileScript keys the file by its path from the real root, and /tmp on macOS is a link.
  const root = await realpath(await mkdtemp(join(tmpdir(), 'subito-')))
  try {
    const project = await loadProject(root)
    const graph = new Graph()
    // Each version of main.ts, compiled for the browser, as a file that Node can import.
    const compile = async (version: number, source: string) => {
      await writeFile(join(root, 'main.ts'), source)
      const file = join(root, `main-${version}.mjs`)
      await writeFile(file, await compileScript(join(root, 'main.ts'), project, graph))
      return pathToFileURL(file).href
    }
    const versions = [
      await compile(1, `log.push('run 1'); import.meta.hot?.accept(); import.meta.hot?.dispose(() => log.push('clean 1'))`),
      await compile(2, `log.push('run 2'); import.meta.hot?.accept(); import.meta.hot?.dispose(() => log.push('clean 2'))`),
      await compile(3, `log.push('run 3'); import.meta.hot?.accept()`),
      await compile(4, `log.push('run 4'); import.meta.hot?.accept()`),
    ]
    // The client imports "/main.ts?t=2", which is main-2.mjs here.
    registerHooks({
      resolve: (specifier, context, next) => {
        const version = /^\/main\.ts\?t=(\d)$/.exec(specifier)?.[1]
        return version ? { url: versions[+version - 1], shortCircuit: true } : next(specifier, context)
      },
    })

    const log: string[] = []
    let onMessage = (_: { data: string }): Promise<unknown> => Promise.reject(new Error('no listener'))
    Object.assign(globalThis, {
      log,
      window: globalThis,
      location: { origin: 'http://localhost', reload: () => log.push('reload') },
      EventSource: class {
        set onmessage(listener: typeof onMessage) {
          onMessage = listener
        }
      },
    })
    const client = join(root, 'client.mjs')
    await writeFile(client, CLIENT.replace(/^<script type="module">|<\/script>$/g, ''))
    await import(pathToFileURL(client).href)

    await import(versions[0])
    for (const version of [2, 3, 4]) await onMessage({ data: `/main.ts?t=${version}` })
    assert.deepEqual(log, ['run 1', 'clean 1', 'run 2', 'clean 2', 'run 3', 'run 4'])
  } finally {
    await rm(root, { recursive: true })
  }
})
