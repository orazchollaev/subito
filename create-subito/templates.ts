// Makes templates/ from the playgrounds, so that new projects start with code the tests already cover.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { stacks } from './src/stacks.ts'

const repository = join(import.meta.dirname, '..')
const templates = join(import.meta.dirname, 'templates')
const subito = JSON.parse(readFileSync(join(repository, 'package.json'), 'utf8'))

const versions = (names: string[]) =>
  Object.fromEntries(
    names.map((name) => {
      const version = subito.devDependencies[name]
      if (!version) throw new Error(`${name} is not in the devDependencies of Subito`)
      return [name, version]
    }),
  )

rmSync(templates, { recursive: true, force: true })
for (const [name, stack] of Object.entries(stacks)) {
  cpSync(join(repository, stack.playground), join(templates, name), {
    recursive: true,
    filter: (path) => !['dist', 'node_modules'].includes(basename(path)),
  })
  const manifest = {
    name,
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: { dev: 'subito', build: 'subito build' },
    ...(stack.dependencies.length && { dependencies: versions(stack.dependencies) }),
    devDependencies: { ...versions(stack.devDependencies), subito: `^${subito.version}` },
  }
  writeFileSync(join(templates, name, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
}
