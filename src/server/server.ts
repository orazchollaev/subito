import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { networkInterfaces } from 'node:os'
import type { Project } from '../config.ts'
import { Browsers } from '../hmr/browsers.ts'
import { Graph } from '../hmr/graph.ts'
import { findUpdates } from '../hmr/updates.ts'
import { watchFiles } from '../hmr/watch.ts'
import { toUrl } from '../paths.ts'
import { createHandler } from './handler.ts'

/** Told about what happens while the server runs. */
export interface Reporter {
  updated(files: string[], reloads: boolean): void
  failed(error: Error): void
}

/** Connects the parts: requests fill the graph, file changes use it to tell the browsers what to update. */
export async function startServer(project: Project, reporter?: Reporter) {
  const { root, host } = project
  const graph = new Graph()
  const browsers = new Browsers()

  const server = createServer(createHandler(project, graph, browsers, reporter?.failed))
  // Without a host, Node listens on every address of this computer.
  server.listen({ port: project.port, host: host === true ? undefined : host || 'localhost' })
  await once(server, 'listening')

  const stopWatching = watchFiles(root, (files) => {
    if (!files.length) return
    const updates = findUpdates(files, root, graph)
    for (const update of updates) browsers.send(update)
    reporter?.updated(files.map((file) => toUrl(file, root).slice(1)), updates.includes('reload'))
  })

  const { port } = server.address() as AddressInfo
  return {
    url: `http://${typeof host === 'string' ? host : 'localhost'}:${port}`,
    networkUrls: host === true ? networkAddresses().map((address) => `http://${address}:${port}`) : [],
    close() {
      stopWatching()
      server.close()
      server.closeAllConnections()
    },
  }
}

const networkAddresses = () =>
  Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === 'IPv4' && !internal)
    .map(({ address }) => address)
