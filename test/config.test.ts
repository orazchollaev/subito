import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { defaults, loadProject } from '../src/config.ts'

async function projectWith(config?: string) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'subito-')))
  if (config) await writeFile(join(root, 'subito.config.ts'), config)
  return { root, [Symbol.asyncDispose]: () => rm(root, { recursive: true }) }
}

test('flags win over the config file, which wins over defaults', async () => {
  await using empty = await projectWith()
  assert.deepEqual(await loadProject(empty.root), { ...defaults, root: empty.root })

  await using project = await projectWith('export default { port: 4000, host: true }')
  const { port, host } = await loadProject(project.root, { port: 5000 })
  assert.deepEqual({ port, host }, { port: 5000, host: true })
})

test('rejects options that do not exist', async () => {
  await using project = await projectWith('export default { prot: 4000 }')
  await assert.rejects(loadProject(project.root), /Unknown option in subito\.config\.ts: prot/)
})
