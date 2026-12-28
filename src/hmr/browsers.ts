import type { ServerResponse } from 'node:http'

/** The open pages. Each one keeps a connection on which it receives messages. */
export class Browsers {
  #connections = new Set<ServerResponse>()

  connect(res: ServerResponse) {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }).flushHeaders()
    this.#connections.add(res)
    res.on('close', () => this.#connections.delete(res))
  }

  send(message: string) {
    for (const res of this.#connections) res.write(`data: ${message}\n\n`)
  }
}
