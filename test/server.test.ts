import assert from 'node:assert/strict'
import { mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { defaults } from '../src/config.ts'
import { startServer } from '../src/server/server.ts'

const root = join(import.meta.dirname, '../playground')
const { url, close } = await startServer({ ...defaults, root, port: 0 })
after(close)

const text = async (path: string, headers = {}) => (await fetch(url + path, { headers })).text()

/** fetch() normalizes "../" and forbids a custom Host, so use a raw request. */
const rawStatus = (path: string, headers = {}) =>
  new Promise((done, fail) => get(url, { path, headers }, (res) => done(res.resume().statusCode)).on('error', fail))

test('serves html, compiled scripts and npm packages', async () => {
  assert.match(await text('/'), /EventSource/)

  const main = await text('/src/main.tsx')
  assert.match(main, /from "\/@dep\/preact\.js"/)
  assert.match(main, /from "\/src\/counter\.tsx"/)
  assert.doesNotMatch(await text('/src/counter.tsx'), /start: number/)

  // preact must live in one chunk shared by both packages, or hooks break.
  const chunk = /chunk-\w+\.js/
  const [shared] = (await text('/@dep/preact.js')).match(chunk)!
  assert.ok((await text('/@dep/preact/hooks.js')).includes(shared))
})

test('css is a module when imported and plain css when linked', async () => {
  assert.match(await text('/src/app.css?import'), /createElement/)
  assert.match(await text('/src/app.css'), /^body \{/m)
})

test('does not serve files outside the root, hidden files or foreign hosts', async () => {
  assert.equal(await rawStatus('/..%2fpackage.json'), 404)
  assert.equal(await rawStatus('/..%5cpackage.json'), 404)
  assert.equal(await rawStatus('/.env'), 404)
  assert.equal(await rawStatus('/', { host: 'evil.example' }), 403)
  assert.equal(await rawStatus('/', { host: '192.168.1.20:3000' }), 200)
})

test('updates css and accepted scripts in place, reloads for other files', { timeout: 5000 }, async () => {
  const events = (await fetch(url + '/@subito/events')).body!.getReader()
  const messageAfterChanging = async (file: string) => {
    await utimes(join(root, file), new Date(), new Date())
    return new TextDecoder().decode((await events.read()).value)
  }
  assert.equal(await messageAfterChanging('src/app.css'), 'data: /src/app.css\n\n')
  assert.equal(await messageAfterChanging('index.html'), 'data: reload\n\n')

  // counter.tsx does not accept changes itself, main.tsx does.
  await text('/src/main.tsx')
  await text('/src/counter.tsx')
  const [, main, version] = (await messageAfterChanging('src/counter.tsx')).match(/^data: (\/src\/main\.tsx\?t=(\d+))\n\n$/)!
  assert.ok((await text(main)).includes(`"/src/counter.tsx?t=${version}"`))
})

test('shows a syntax error on the page and keeps running', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'subito-'))
  await writeFile(join(dir, 'index.html'), '<script type="module" src="./main.ts"></script>')
  await writeFile(join(dir, 'main.ts'), 'const = 1')
  const broken = await startServer({ ...defaults, root: dir, port: 0 })
  try {
    const response = await fetch(broken.url)
    assert.equal(response.status, 500)
    assert.match(await response.text(), /main\.ts:1:6/)
    await writeFile(join(dir, 'lazy.ts'), 'export {}')
    await writeFile(join(dir, 'main.ts'), 'import("./lazy")')
    assert.equal((await fetch(broken.url)).status, 200)
    // The watcher may already have seen the new file and added a version.
    assert.match(await (await fetch(broken.url + '/main.ts')).text(), /import\("\/lazy\.ts(\?t=\d+)?"\)/)
  } finally {
    broken.close()
    await rm(dir, { recursive: true })
  }
})
