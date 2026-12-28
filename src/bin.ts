#!/usr/bin/env node
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildProject } from './build/build.ts'
import { loadProject } from './config.ts'
import { startServer } from './server/server.ts'

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { port: { type: 'string' }, host: { type: 'boolean' } },
  })
  const building = positionals[0] === 'build'
  const project = await loadProject(resolve(positionals[building ? 1 : 0] ?? '.'), {
    ...(values.port && { port: Number(values.port) }),
    ...(values.host && { host: true }),
  })
  if (building) {
    for (const [file, size] of await buildProject(project)) console.log(`${(size / 1000).toFixed(1).padStart(8)} kB  dist/${file}`)
  } else {
    const { url, networkUrls } = await startServer(project)
    console.log(`subito → ${url}`)
    for (const networkUrl of networkUrls) console.log(`network → ${networkUrl}`)
  }
} catch (error) {
  const { code, message, port } = error as NodeJS.ErrnoException & { port?: number }
  console.error(code === 'EADDRINUSE' ? `Port ${port} is already in use. Stop the other program or pass --port.` : message)
  process.exit(1)
}
