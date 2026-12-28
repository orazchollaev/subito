import { readFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { isIP } from 'node:net'
import { extname, join, relative } from 'node:path'
import { assetModule, cssModule } from '../compile/assets.ts'
import { Deps } from '../compile/deps.ts'
import { compileScript } from '../compile/script.ts'
import { compileStyles } from '../compile/styles.ts'
import type { Project } from '../config.ts'
import type { Browsers } from '../hmr/browsers.ts'
import type { Graph } from '../hmr/graph.ts'
import { isFile, isScript } from '../paths.ts'
import { renderError, renderPage } from './html.ts'

const JS = 'text/javascript'
const CSS = 'text/css'
const HTML = 'text/html; charset=utf-8'
const TYPES: Record<string, string> = {
  '.css': CSS,
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
}

/** Answers every request: decides what a URL is and who produces it. */
export function createHandler(
  project: Project,
  graph: Graph,
  browsers: Browsers,
  onError?: (error: Error) => void,
) {
  const { root } = project
  const deps = new Deps()

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const send = (status: number, type: string, body: string | Buffer) =>
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }).end(body)

    if (!isAllowedHost(req.headers.host, project.host)) return send(403, 'text/plain', 'Forbidden')

    const url = new URL(req.url!, 'http://localhost')
    const path = decodeURIComponent(url.pathname)
    const imported = url.searchParams.has('import')
    if (path === '/@subito/events') return browsers.connect(res)

    const dep = deps.get(path)
    if (dep !== undefined) {
      if (!path.endsWith('.css')) return send(200, JS, dep)
      return imported ? send(200, JS, cssModule(path)) : send(200, CSS, dep)
    }

    const hidden = /(^|[\\/])\./.test(relative(root, join(root, path))) // also matches "../", so nothing outside root
    const file = hidden ? undefined : findFile(path, req.headers.accept)
    if (!file) return send(404, HTML, renderError('Not found'))

    if (extname(file) === '.html') return send(200, HTML, await renderPage(file, project, deps))
    if (isScript(file)) return send(200, JS, await compileScript(file, project, graph))
    if (imported) {
      const version = url.searchParams.get('t')
      return send(200, JS, await assetModule(version ? `${path}?t=${version}` : path, file))
    }
    if (extname(file) === '.css') {
      const { code, sources } = await compileStyles(file, project)
      graph.updateStyles(path, sources)
      return send(200, CSS, code)
    }
    send(200, TYPES[extname(file)] ?? 'application/octet-stream', await readFile(file))
  }

  function findFile(path: string, accept = ''): string | undefined {
    const name = path.endsWith('/') ? path + 'index.html' : path
    const candidates = [join(root, name), join(root, 'public', name)]
    // Client-side routes such as /about are answered by the app itself.
    if (accept.includes('text/html') && !extname(path)) candidates.push(join(root, 'index.html'))
    return candidates.find(isFile)
  }

  return (req: IncomingMessage, res: ServerResponse) => {
    handle(req, res).catch((error: Error) => {
      onError?.(error)
      res.writeHead(500, { 'content-type': HTML }).end(renderError(error.message))
    })
  }
}

/** Blocks other names that point at this machine (DNS rebinding). An IP address cannot be faked that way. */
function isAllowedHost(header: string | undefined, host: boolean | string): boolean {
  const name = URL.parse(`http://${header}`)?.hostname.replace(/^\[|\]$/g, '')
  return name !== undefined && (name === 'localhost' || name === host || isIP(name) > 0)
}
