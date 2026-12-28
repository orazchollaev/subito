import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { stacks } from '../src/stacks.ts'

const node = (cwd: string, ...args: string[]) => spawnSync(process.execPath, args, { cwd, encoding: 'utf8' })
const create = (cwd: string, ...args: string[]) => node(cwd, join(import.meta.dirname, '../src/index.ts'), ...args)

test('creates every template, and never writes over files', () => {
  const made = node('.', join(import.meta.dirname, '../templates.ts'))
  assert.equal(made.status, 0, made.stderr)
  const cwd = mkdtempSync(join(tmpdir(), 'create-subito-'))
  try {
    for (const name of Object.keys(stacks)) {
      const { status, stderr } = create(cwd, `My ${name}`, '--template', name)
      assert.equal(status, 0, stderr)
      const root = join(cwd, `My ${name}`)
      const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
      assert.equal(manifest.name, `my-${name}`)
      assert.match(manifest.devDependencies.subito, /^\^\d/)
      for (const file of ['index.html', 'src/logo.svg', 'public/icon.svg', '.gitignore']) assert.ok(existsSync(join(root, file)), file)
      assert.ok(!existsSync(join(root, 'dist')))
    }

    const again = create(cwd, 'My vue', '--template', 'react')
    assert.equal(again.status, 1)
    assert.match(again.stderr, /My vue is not empty/)
    assert.match(create(cwd, 'new', '--template', 'angular').stderr, /no template "angular"/)
    assert.match(create(cwd, 'new').stderr, /pass both answers/)
    assert.ok(!existsSync(join(cwd, 'new')))
  } finally {
    rmSync(cwd, { recursive: true, maxRetries: 5 })
  }
})
