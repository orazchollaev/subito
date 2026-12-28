import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildProject } from '../src/build/build.ts'
import { loadProject } from '../src/config.ts'
import { startServer } from '../src/server/server.ts'

test('import.meta.env has the mode and public variables, never the others', async () => {
  const root = await mkdtemp(join(tmpdir(), 'subito-'))
  const write = (name: string, text: string) => writeFile(join(root, name), text)
  await write('index.html', '<script type="module" src="/main.js"></script>')
  await write('main.js', `if (import.meta.env.DEV) console.log('only dev')
    console.log(import.meta.env.VITE_API, import.meta.env.SECRET, import.meta.env)`)
  await write('.env', 'VITE_API=everywhere\nSECRET=hunter2')
  await write('.env.production', 'VITE_API=live')
  const project = { ...(await loadProject(root)), port: 0 }
  const { url, close } = await startServer(project)
  try {
    const dev = await (await fetch(url + '/main.js')).text()
    assert.match(dev, /console\.log\("everywhere"/)
    assert.match(dev, /only dev/)
    // The source map holds the original code, but no values.
    assert.doesNotMatch(dev, /hunter2/)
    await write('.env', 'VITE_API=changed')
    assert.match(await (await fetch(url + '/main.js')).text(), /console\.log\("changed"/)

    await write('.env', 'SECRET=hunter2')
    await buildProject(project)
    const [name] = await readdir(join(root, 'dist/assets'))
    const built = await readFile(join(root, 'dist/assets', name), 'utf8')
    assert.match(built, /"live"/)
    assert.doesNotMatch(built, /only dev|hunter2/)
  } finally {
    close()
    await rm(root, { recursive: true })
  }
})
