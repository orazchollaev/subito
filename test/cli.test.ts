import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'

const bin = join(import.meta.dirname, '../src/bin.ts')
const run = (...args: string[]) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' })

function project() {
  const root = mkdtempSync(join(tmpdir(), 'subito-'))
  writeFileSync(join(root, 'index.html'), '<script type="module" src="/main.ts"></script>')
  writeFileSync(join(root, 'main.ts'), 'console.log(1)')
  return { root, [Symbol.dispose]: () => rmSync(root, { recursive: true, maxRetries: 5 }) }
}

test('prints help, and plain text when the output is not a terminal', () => {
  const { stdout, status } = run('--help')
  assert.equal(status, 0)
  assert.match(stdout, /subito build \[folder\]/)
  assert.doesNotMatch(stdout, /\x1b/)
})

test('build lists the files, or shows the broken code and fails', () => {
  using files = project()
  const good = run('build', files.root)
  assert.equal(good.status, 0, good.stderr)
  assert.match(good.stdout, /●─* +0\.\d kB +gzip 0\.\d kB +assets\/main-\w+\.js/)

  writeFileSync(join(files.root, 'main.ts'), '\tconst = 1')
  const bad = run('build', files.root)
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /× main\.ts:1:8 {2}Expected identifier/)
  assert.match(bad.stderr, /1 │ \tconst = 1\n +│ \t {6}\^/)
})

test('dev reports saves and shows an error once', { timeout: 15000 }, async () => {
  using files = project()
  const child = spawn(process.execPath, [bin, 'dev', files.root, '--port', '0'])
  let output = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => (output += chunk))
  const until = async (pattern: RegExp) => {
    for (let i = 0; i < 250 && !pattern.test(output); i++) await wait(20)
    assert.match(output, pattern)
    return output.match(pattern)!
  }
  try {
    const [, url] = await until(/Local +(http:\S+)/)
    writeFileSync(join(files.root, 'main.ts'), 'const = 1')
    await until(/♫ main\.ts/)
    await fetch(url)
    await fetch(url)
    await until(/× main\.ts:1:7/)
    assert.equal(output.split('× main.ts').length, 2)
  } finally {
    child.kill()
    await new Promise((done) => child.on('close', done))
  }
})
