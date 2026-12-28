import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { buildProject } from '../src/build/build.ts'
import { defaults } from '../src/config.ts'
import { startServer } from '../src/server/server.ts'

/** A running project inside this one, so that its packages are found. */
async function open(files: Record<string, string>) {
  const root = await mkdtemp(join(import.meta.dirname, '../.tmp-'))
  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, name)), { recursive: true })
    await writeFile(join(root, name), content)
  }
  const project = { ...defaults, root, port: 0, alias: { '@': 'src' } }
  const { url, close } = await startServer(project)
  const text = async (path: string) => {
    const response = await fetch(url + path)
    const body = await response.text()
    assert.equal(response.status, 200, body)
    return body.replace(/\/\*# source[\s\S]*/, '')
  }
  const builtCss = async () => {
    await buildProject(project)
    const names = await readdir(join(root, 'dist/assets'))
    return readFile(join(root, 'dist/assets', names.find((name) => name.endsWith('.css'))!), 'utf8')
  }
  const stop = async () => {
    close()
    await rm(root, { recursive: true })
  }
  return { root, url, text, builtCss, [Symbol.asyncDispose]: stop }
}

test('puts imported CSS in, inlines package fonts and keeps project files as URLs', { timeout: 10000 }, async () => {
  await using app = await open({
    'src/app.css': `@import 'pkg/font.css'; @import './part.css'; body { background: url(./logo.svg) url(/api/x.png) url('@/logo.svg') }`,
    'src/part.css': '.part { color: red }',
    'src/logo.svg': '<svg/>',
    'node_modules/pkg/package.json': '{ "name": "pkg" }',
    'node_modules/pkg/font.css': '@font-face { font-family: X; src: url(./x.woff2) }',
    'node_modules/pkg/x.woff2': 'font',
  })
  const css = await app.text('/src/app.css')
  assert.match(css, /src: url\("?data:font\/woff2/)
  assert.match(css, /\.part/)
  assert.match(css, /url\("?\/src\/logo\.svg"?\)\s+url\("?\/api\/x\.png"?\)\s+url\("?\/src\/logo\.svg/)

  // Saving an imported file loads the stylesheet that contains it again.
  const events = (await fetch(app.url + '/@subito/events')).body!.getReader()
  await utimes(join(app.root, 'src/part.css'), new Date(), new Date())
  assert.equal(new TextDecoder().decode((await events.read()).value), 'data: /src/app.css\n\n')
})

test('compiles Tailwind, also in Vue styles, and updates it when a class is added', { timeout: 20000 }, async () => {
  await using app = await open({
    'index.html': '<script type="module" src="/src/main.js"></script>',
    'src/main.js': `import './app.css'; import V from './V.vue'; import.meta.hot?.accept(); console.log(V, 'p-3')`,
    'src/app.css': `@import 'tailwindcss'; @theme { --color-brand: #123456 }`,
    'src/V.vue': `<template><b class="text-brand">hi</b></template>
      <style scoped>@reference './app.css'; b { @apply font-bold }</style>`,
  })
  await app.text('/')
  await app.text('/src/main.js')
  const css = await app.text('/src/app.css')
  assert.match(css, /\.p-3 \{/)
  assert.match(css, /\.text-brand \{/)
  assert.doesNotMatch(css, /\.p-7 \{/)
  const vue = await app.text('/src/V.vue')
  assert.match(vue, /font-weight/)
  assert.doesNotMatch(vue.match(/textContent = .*/)![0], /@apply|@reference/)

  const events = (await fetch(app.url + '/@subito/events')).body!.getReader()
  await writeFile(join(app.root, 'src/main.js'), `import './app.css'; import.meta.hot?.accept(); console.log('p-7')`)
  assert.match(new TextDecoder().decode((await events.read()).value), /data: \/src\/app\.css\n\n/)
  assert.match(await app.text('/src/app.css'), /\.p-7 \{/)

  const built = await app.builtCss()
  assert.match(built, /\.p-7\{/)
  assert.match(built, /--color-brand: ?#123456/)
  assert.doesNotMatch(built, /@tailwind|@theme/)
})
