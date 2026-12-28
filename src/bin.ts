#!/usr/bin/env node
import { relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildProject } from './build/build.ts'
import { loadProject } from './config.ts'
import { built, failed, help, ready, updated, version } from './output.ts'
import { startServer } from './server/server.ts'

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      port: { type: 'string' },
      host: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  })
  if (values.help) console.log(help)
  else if (values.version) console.log(version)
  else await run(positionals, { ...(values.port && { port: Number(values.port) }), ...(values.host && { host: true }) })
} catch (error) {
  const { code, port } = error as NodeJS.ErrnoException & { port?: number }
  const inUse = new Error(`Port ${port} is already in use. Stop the other program or pass --port.`)
  console.error(failed(code === 'EADDRINUSE' ? inUse : (error as Error)))
  process.exit(1)
}

async function run(positionals: string[], flags: { port?: number; host?: true }) {
  const hasCommand = positionals[0] === 'build' || positionals[0] === 'dev'
  const project = await loadProject(resolve(positionals[hasCommand ? 1 : 0] ?? '.'), flags)

  if (positionals[0] === 'build') {
    const files = await buildProject(project)
    console.log(built(files, relative(process.cwd(), resolve(project.root, 'dist')) || '.'))
    return
  }

  // The browser asks for a broken file more than once. Show each error once per save.
  let lastError = ''
  const { url, networkUrls } = await startServer(project, {
    updated(files, reloads) {
      lastError = ''
      console.log(updated(files, reloads))
    },
    failed(error) {
      if (error.message !== lastError) console.error(failed(error))
      lastError = error.message
    },
  })
  console.log(ready(url, networkUrls))
}
