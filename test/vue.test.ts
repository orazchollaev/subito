import assert from 'node:assert/strict'
import { mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { defaults } from '../src/config.ts'
import { startServer } from '../src/server/server.ts'

const project = join(import.meta.dirname, '..')

test('compiles .vue files and updates them in place', { timeout: 5000 }, async () => {
  const root = join(project, 'playground-vue')
  const { url, close } = await startServer({ ...defaults, root, port: 0 })
  try {
    assert.equal((await fetch(url)).status, 200)
    assert.match(await (await fetch(url + '/src/App.vue')).text(), /from "\/src\/Counter\.vue"/)
    const counter = await (await fetch(url + '/src/Counter.vue')).text()
    assert.match(counter, /button\[data-v-\w{8}\]/)
    assert.match(counter, /from "\/@dep\/vue\.js"/)

    const events = (await fetch(url + '/@subito/events')).body!.getReader()
    await utimes(join(root, 'src/Counter.vue'), new Date(), new Date())
    assert.match(new TextDecoder().decode((await events.read()).value), /^data: \/src\/Counter\.vue\?t=\d+\n\n$/)
  } finally {
    close()
  }
})

test('reports template errors with their position', async () => {
  // Inside the project, so that "vue" can be found.
  const dir = await mkdtemp(join(project, '.tmp-'))
  await writeFile(join(dir, 'index.html'), '<script type="module" src="./App.vue"></script>')
  await writeFile(join(dir, 'App.vue'), '<template>\n  <p v-if>hi</p>\n</template>')
  const { url, close } = await startServer({ ...defaults, root: dir, port: 0 })
  try {
    const response = await fetch(url)
    assert.equal(response.status, 500)
    assert.match(await response.text(), /App\.vue:2:5: ERROR: .*v-if/)
  } finally {
    close()
    await rm(dir, { recursive: true })
  }
})
