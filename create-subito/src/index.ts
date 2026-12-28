#!/usr/bin/env node
import { cancel, confirm, intro, isCancel, outro, select, text } from '@clack/prompts'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { parseArgs, styleText } from 'node:util'
import { stacks } from './stacks.ts'

const names = Object.keys(stacks)
const help = `
  create-subito [folder] [--template <name>]

  Templates: ${names.join(', ')}
`

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { template: { type: 'string', short: 't' }, help: { type: 'boolean', short: 'h' } },
  })
  if (values.help) console.log(help)
  else await create(positionals[0], values.template)
} catch (error) {
  console.error(`\n  ${styleText('red', '×', { stream: process.stderr })} ${(error as Error).message}\n`)
  process.exit(1)
}

async function create(folder?: string, template?: string) {
  const interactive = process.stdin.isTTY && process.stdout.isTTY
  if (!interactive && !(folder && template)) throw new Error(`Without a terminal, pass both answers:\n${help}`)
  if (template !== undefined && !names.includes(template)) {
    throw new Error(`There is no template "${template}". Choose from ${names.join(', ')}.`)
  }
  const wrongFolder = folder && problemWith(folder)
  if (wrongFolder) throw new Error(wrongFolder)

  intro(`${styleText('yellow', '♪')} ${styleText(['yellow', 'bold', 'italic'], 'subito')}`)
  folder ??= answer(
    await text({
      message: 'Where should the project go?',
      placeholder: 'my-app',
      defaultValue: 'my-app',
      validate: (value) => problemWith(value || 'my-app'),
    }),
  )
  template ??= answer(
    await select({
      message: 'What do you want to use?',
      options: names.map((value) => ({ value, label: stacks[value].title })),
    }),
  )

  const root = resolve(folder)
  const manager = packageManager()
  write(root, template, manager)

  const start = interactive && answer(await confirm({ message: `Install with ${manager} and start now?` }))
  if (start) {
    outro(`Created ${root}`)
    // The shell finds pnpm.cmd on Windows. Only fixed words go through it.
    const run = (command: string) => spawnSync(command, { cwd: root, stdio: 'inherit', shell: true }).status
    if (run(`${manager} install`) !== 0) throw new Error(`${manager} install failed. The project is in ${root}`)
    run(`${manager} run dev`)
    return
  }
  const path = relative(process.cwd(), root)
  const steps = [path && `cd ${/\s/.test(path) ? `"${path}"` : path}`, `${manager} install`, `${manager} run dev`]
  outro(`Created ${root}\n\n${steps.filter(Boolean).map((step) => `   ${step}`).join('\n')}`)
}

function answer<T>(value: T): Exclude<T, symbol> {
  if (!isCancel(value)) return value as Exclude<T, symbol>
  cancel('Stopped.')
  process.exit(1)
}

function problemWith(folder: string): string | undefined {
  const root = resolve(folder)
  if (!existsSync(root)) return
  if (!statSync(root).isDirectory()) return `${folder} is a file.`
  if (readdirSync(root).some((name) => name !== '.git')) return `${folder} is not empty. Choose another folder.`
}

/** `pnpm create` and the others say who they are in this variable. */
function packageManager(): string {
  const name = process.env.npm_config_user_agent?.split('/')[0] ?? ''
  return ['npm', 'pnpm', 'yarn', 'bun'].includes(name) ? name : 'pnpm'
}

function write(root: string, template: string, manager: string) {
  cpSync(join(import.meta.dirname, '../templates', template), root, { recursive: true })

  const file = join(root, 'package.json')
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  manifest.name = basename(root).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[._-]+|-+$/g, '') || 'my-app'
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')

  // Written here because npm leaves .gitignore files out of packages.
  writeFileSync(join(root, '.gitignore'), 'node_modules\ndist\n')
  if (manager === 'pnpm') {
    writeFileSync(join(root, 'pnpm-workspace.yaml'), 'allowBuilds:\n  esbuild: false # works without its install script\n')
  }
}
