import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { buildProject } from '../src/build/build.ts'
import { defaults } from '../src/config.ts'

/** A throwaway project inside this one, so that its packages are found. */
function temporary(files: Record<string, string>) {
  const root = mkdtempSync(join(import.meta.dirname, '../.tmp-'))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
  const read = (path: string) => readFileSync(join(root, 'dist', path), 'utf8')
  const asset = (pattern: RegExp) => {
    const names = readdirSync(join(root, 'dist/assets')).filter((name) => pattern.test(name))
    assert.equal(names.length, 1, `${pattern} matches ${names}`)
    return 'assets/' + names[0]
  }
  return { root, read, asset, [Symbol.dispose]: () => rmSync(root, { recursive: true }) }
}

test('bundles scripts, styles and images and points the page at them', async () => {
  using files = temporary({
    'index.html': `<html><head><link rel="icon" href="/icon.svg"><script src="classic.js"></script></head>
      <body><img src="./photo.png"><a href="https://example.com/x">x</a><script type="module" src="/src/main.ts"></script></body></html>`,
    'classic.js': 'var shared = 1',
    'photo.png': 'photo',
    'public/icon.svg': '<svg/>',
    'src/main.ts': `import './app.css'; import url from '@/logo.svg'; import data from './data.json'
      import.meta.hot?.accept(); console.log(url, data.text, process.env.NODE_ENV); import('./lazy')`,
    'src/app.css': 'body { background: url(./logo.svg) }',
    'src/logo.svg': '<svg/>',
    'src/data.json': '{ "text": "from json" }',
    'src/lazy.ts': `import './lazy.css'; console.log('lazy')`,
    'src/lazy.css': '.lazy { color: red }',
  })
  await buildProject({ ...defaults, root: files.root, base: '/sub/', alias: { '@': 'src' } })

  const html = files.read('index.html')
  for (const path of [/^main-.*\.js$/, /^main-.*\.css$/, /^lazy-.*\.css$/, /^photo-.*\.png$/, /^classic-.*\.js$/])
    assert.ok(html.includes(`"/sub/${files.asset(path)}"`), `${path} in ${html}`)
  assert.match(html, /href="\/sub\/icon\.svg"/)
  assert.match(html, /href="https:\/\/example\.com\/x"/)
  assert.doesNotMatch(html, /EventSource/)
  assert.equal(files.read('icon.svg'), '<svg/>')
  assert.equal(files.read(files.asset(/^classic/)), 'var shared = 1')

  const main = files.read(files.asset(/^main-.*\.js$/))
  assert.match(main, /from json/)
  assert.match(main, /"production"/)
  assert.doesNotMatch(main, /\.accept/)
  const logo = '/sub/' + files.asset(/^logo-/)
  assert.ok(main.includes(logo))
  assert.ok(files.read(files.asset(/^main-.*\.css$/)).includes(logo))
})

test('puts Vue and Svelte styles in a CSS file and leaves hot updates out', async () => {
  using files = temporary({
    'index.html': '<script type="module" src="/main.js"></script>',
    'main.js': `import V from './V.vue'; import S from './S.svelte'; console.log(V, S)`,
    'V.vue': '<template><p>hi</p></template><style scoped>p { color: red }</style>',
    'S.svelte': '<p>hi</p><style>p { color: blue }</style>',
  })
  await buildProject({ ...defaults, root: files.root })
  const css = files.read(files.asset(/\.css$/))
  assert.match(css, /p\[data-v-\w{8}\]\{color:red\}/)
  assert.match(css, /p\.svelte-\w+\{color:/)
  assert.doesNotMatch(files.read(files.asset(/\.js$/)), /__subito|__VUE_HMR_RUNTIME__\.reload/)
})

test('keeps the last build when the new one fails, and folders it did not make', async () => {
  using files = temporary({
    'index.html': '<script type="module" src="/main.js"></script>',
    'main.js': 'const = 1',
    'dist/index.html': 'last build',
  })
  const project = { ...defaults, root: files.root }
  await assert.rejects(buildProject(project), /main\.js:1:6/)
  assert.equal(files.read('index.html'), 'last build')

  writeFileSync(join(files.root, 'main.js'), 'console.log(1)')
  await buildProject(project)
  assert.match(files.read('index.html'), /assets\/main-/)

  rmSync(join(files.root, 'dist'), { recursive: true })
  mkdirSync(join(files.root, 'dist'))
  writeFileSync(join(files.root, 'dist/thesis.txt'), 'mine')
  await assert.rejects(buildProject(project), /does not look like a build/)
  assert.ok(existsSync(join(files.root, 'dist/thesis.txt')))
})

test('explains what it cannot bundle', async () => {
  using files = temporary({ 'index.html': `<script type="module">import './x.js'</script>` })
  await assert.rejects(buildProject({ ...defaults, root: files.root }), /move the inline script to a file/)
})
