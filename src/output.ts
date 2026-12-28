import type { BuildFailure } from 'esbuild'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { styleText } from 'node:util'
import { gzipSync } from 'node:zlib'

// styleText leaves the colors out when the output is not a terminal, or when NO_COLOR is set.
const yellow = (text: string) => styleText('yellow', text)
const red = (text: string) => styleText('red', text)
const dim = (text: string) => styleText('dim', text)
const bold = (text: string) => styleText('bold', text)

export const version: string = JSON.parse(readFileSync(join(import.meta.dirname, '../package.json'), 'utf8')).version

const title = (text: string) => `\n  ${yellow('♪')} ${styleText(['yellow', 'bold', 'italic'], 'subito')} ${dim(version)}  ${text}\n`
const elapsed = () => `${Math.round(performance.now())} ms`
const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`

export const help = `${title('a tiny dev server')}
  ${bold('subito')} [folder]          start the dev server
  ${bold('subito build')} [folder]    write the finished site to dist/

  ${bold('--port')} <number>          use another port
  ${bold('--host')}                   let other devices on your network open the page
  ${bold('--version')}                print the version
  ${bold('--help')}                   print this
`

export function ready(url: string, networkUrls: string[]): string {
  const network = networkUrls.length ? networkUrls.map(bold) : [dim('add --host to open it on your phone')]
  return `${title(`ready in ${elapsed()}`)}
  Local    ${bold(url)}
${network.map((text, i) => `  ${i ? '       ' : 'Network'}  ${text}`).join('\n')}

  ${dim('♪ a part changes   ♫ the page reloads   Ctrl+C stops')}
`
}

/** One line per save. */
export function updated(files: string[], reloads: boolean): string {
  const names = files.length > 3 ? `${files.slice(0, 3).join(', ')} and ${files.length - 3} more` : files.join(', ')
  return `  ${dim(new Date().toLocaleTimeString('en-GB'))}  ${yellow(reloads ? '♫' : '♪')} ${names}`
}

/** Every file is a note on a line: the bigger the file, the further to the right. */
export function built(files: Map<string, Uint8Array>, folder: string): string {
  const WIDTH = 24
  const sorted = [...files].sort(([, a], [, b]) => b.length - a.length)
  const largest = Math.log(sorted[0][1].length + 1)
  const rows = sorted.map(([path, content]) => {
    const position = Math.round((Math.log(content.length + 1) / largest) * WIDTH)
    const isText = /\.(html|js|css|svg|json)$/.test(path)
    const zipped = isText ? `gzip ${kilobytes(gzipSync(content).length)}` : ''
    const line = dim('─'.repeat(position)) + yellow('●') + dim('─'.repeat(WIDTH - position))
    return `  ${line}  ${kilobytes(content.length).padStart(9)}  ${dim(zipped.padEnd(14))}  ${path}`
  })
  const total = sorted.reduce((sum, [, content]) => sum + content.length, 0)
  return `${title(`built in ${elapsed()}`)}
${rows.join('\n')}

  ${bold(kilobytes(total))} in ${folder}
`
}

/** Shows the code around a syntax error, or just the message for anything else. */
export function failed(error: Error): string {
  const { errors = [] } = error as Partial<BuildFailure>
  if (!errors.length) return `\n  ${red('×')} ${error.message}\n`
  return errors
    .map(({ text, location }) => {
      if (!location) return `\n  ${red('×')} ${text}\n`
      const { file, line, column, length, lineText } = location
      const number = `  ${line} │ `
      // Tabs stay tabs, so that the marker lines up.
      const indent = ' '.repeat(number.length - 2) + '│ ' + lineText.slice(0, column).replace(/[^\t]/g, ' ')
      const code = lineText ? `\n\n  ${dim(number)}${lineText}\n  ${dim(indent)}${red('^'.repeat(Math.max(1, length)))}` : ''
      return `\n  ${red('×')} ${bold(`${file}:${line}:${column + 1}`)}  ${text}${code}\n`
    })
    .join('')
}
