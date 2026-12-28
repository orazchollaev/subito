import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

/** What importing a file that is not a script gives: a loaded stylesheet, the JSON data or the URL. */
export async function assetModule(url: string, file: string): Promise<string> {
  if (extname(file) === '.css') return cssModule(url)
  if (extname(file) === '.json') return `export default ${await readFile(file, 'utf8')}`
  return `export default ${JSON.stringify(url)}`
}

/** Adds a <link> and waits until it is loaded. */
export const cssModule = (url: string) => `
const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: ${JSON.stringify(url)} })
await new Promise((done) => {
  link.onload = link.onerror = done
  document.head.append(link)
})
`
