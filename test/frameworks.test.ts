import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildProject } from '../src/build/build.ts'
import { defaults, loadProject, type Config } from '../src/config.ts'
import { startServer } from '../src/server/server.ts'

const project = join(import.meta.dirname, '..')

async function open(root: string, config: Partial<Config> = {}) {
  const { url, close } = await startServer({ ...(await loadProject(root)), ...config, port: 0 })
  const get = async (path: string, headers = {}) => {
    const response = await fetch(url + path, { headers })
    return { status: response.status, text: await response.text() }
  }
  const page = await get('/')
  assert.equal(page.status, 200, page.text)
  return { get, [Symbol.dispose]: close }
}

/** A throwaway project inside this one, so that its packages are found. */
async function temporary(files: Record<string, string>) {
  const root = await mkdtemp(join(project, '.tmp-'))
  await mkdir(join(root, 'public'))
  for (const [name, content] of Object.entries(files)) await writeFile(join(root, name), content)
  return { root, [Symbol.asyncDispose]: () => rm(root, { recursive: true }) }
}

test('React: CommonJS packages have named exports', async () => {
  using server = await open(join(project, 'playground-react'))
  assert.match((await server.get('/@dep/react.js')).text, /as useState\b/)
  assert.match((await server.get('/@dep/react-dom/client.js')).text, /as createRoot\b/)
  assert.match((await server.get('/src/Counter.tsx')).text, /from "\/@dep\/react\/jsx-runtime\.js"/)
})

test('Svelte: components compile and accept their own changes', async () => {
  using server = await open(join(project, 'playground-svelte'))
  const { text } = await server.get('/src/Counter.svelte')
  assert.match(text, /import\.meta\.hot = \{ accept\(onUpdate\)/)
  assert.match(text, /from "\/@dep\/svelte\/internal\/client\.js"/)
})

test('takes the JSX package from tsconfig.json, for every file', async () => {
  await using files = await temporary({
    'index.html': '<script type="module" src="/main.tsx"></script>',
    'main.tsx': `import { App } from '@/app'; console.log(<App />)`,
    'app.tsx': 'export const App = () => <b>hi</b>',
    'tsconfig.json': '{ "compilerOptions": { "jsx": "react-jsx", "jsxImportSource": "preact" } }',
  })
  const alias = { '@': '.' }
  using server = await open(files.root, { alias })
  assert.equal((await server.get('/@dep/preact/jsx-runtime.js')).status, 200)
  // React is installed here, so only this shows that it was not used.
  assert.equal((await server.get('/@dep/react/jsx-runtime.js')).status, 404)

  const built = await buildProject({ ...defaults, root: files.root, alias })
  const code = [...built].filter(([name]) => name.endsWith('.js')).map(([, content]) => Buffer.from(content).toString())
  assert.doesNotMatch(code.join(), /react\.transitional\.element/)
})

test('bundles packages that only a worker uses', async () => {
  await using files = await temporary({
    'index.html': '<script type="module" src="/main.ts"></script>',
    'main.ts': `new Worker(new URL('./work.ts', import.meta.url), { type: 'module' })`,
    'work.ts': `import { h } from 'preact'; postMessage(typeof h)`,
  })
  using server = await open(files.root)
  assert.match((await server.get('/main.ts')).text, /new URL\("\.\/work\.ts", import\.meta\.url\)/)
  assert.match((await server.get('/work.ts')).text, /from "\/@dep\/preact\.js"/)
  assert.equal((await server.get('/@dep/preact.js')).status, 200)
})

test('plain JS: alias, JSON and images', async () => {
  using server = await open(join(project, 'playground-vanilla'))
  const { text } = await server.get('/src/main.js')
  assert.match(text, /from "\/src\/label\.ts"/)
  assert.match(text, /from "\/src\/logo\.svg\?import"/)
  assert.equal((await server.get('/src/logo.svg?import')).text, 'export default "/src/logo.svg"')
  assert.match((await server.get('/src/logo.svg')).text, /^<svg/)
  assert.match((await server.get('/src/texts.json?import')).text, /^export default \{ "button"/)
})

test('serves public files and lets the app answer unknown pages', async () => {
  await using files = await temporary({ 'index.html': '<title>app</title>', 'public/robots.txt': 'hello' })
  using server = await open(files.root)
  assert.equal((await server.get('/robots.txt')).text, 'hello')
  assert.match((await server.get('/about', { accept: 'text/html' })).text, /<title>app/)
  assert.equal((await server.get('/about')).status, 404)
  assert.equal((await server.get('/missing.png', { accept: 'text/html' })).status, 404)
})

test('uses the plugins and the jsx package from the config', async () => {
  await using files = await temporary({
    'index.html': '<script type="module" src="/main.jsx"></script>',
    'main.jsx': 'export default <p>{NAME}</p>',
  })
  const plugin: Config['plugins'][number] = {
    name: 'test',
    setup: ({ onLoad }) =>
      onLoad({ filter: /main\.jsx$/ }, () => ({ contents: 'export default <p>from plugin</p>', loader: 'jsx' })),
  }
  using server = await open(files.root, { jsx: 'preact', plugins: [plugin] })
  const { text } = await server.get('/main.jsx')
  assert.match(text, /from plugin/)
  assert.match(text, /@dep\/preact\/jsx-runtime\.js/)
})

test('listens on the network only when asked', async () => {
  const root = join(project, 'playground')
  const local = await startServer({ ...defaults, root, port: 0 })
  const open = await startServer({ ...defaults, root, port: 0, host: true })
  try {
    assert.deepEqual(local.networkUrls, [])
    for (const url of open.networkUrls) assert.equal((await fetch(url)).status, 200)
    for (const url of open.networkUrls) {
      const closed = new URL(url)
      closed.port = new URL(local.url).port
      await assert.rejects(fetch(closed, { signal: AbortSignal.timeout(1000) }))
    }
  } finally {
    local.close()
    open.close()
  }
})
