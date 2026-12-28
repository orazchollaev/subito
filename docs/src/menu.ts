import { getCollection, type CollectionEntry } from 'astro:content'

/** The order of the docs. A page that is missing here fails the build. */
const GROUPS = {
  Start: ['index', 'command-line', 'config', 'move-from-vite'],
  Frameworks: ['vue', 'react', 'preact', 'svelte', 'vanilla', 'other-frameworks'],
  Features: ['hot-updates', 'css-and-tailwind', 'packages-and-files', 'env', 'web-workers', 'phone'],
  'Go live': ['build', 'deploy'],
  Understand: ['how-it-works', 'errors', 'limits'],
}

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const docUrl = (id: string) => (id === 'index' ? `${base}docs/` : `${base}docs/${id}/`)

export async function loadMenu() {
  const pages = await getCollection('docs')
  const find = (id: string): CollectionEntry<'docs'> => {
    const page = pages.find((page) => page.id === id)
    if (!page) throw new Error(`menu.ts names a page that does not exist: ${id}`)
    return page
  }
  const groups = Object.entries(GROUPS).map(([name, ids]) => ({ name, pages: ids.map(find) }))
  const all = groups.flatMap(({ pages }) => pages)
  const lost = pages.filter((page) => !all.includes(page))
  if (lost.length) throw new Error(`Not in menu.ts: ${lost.map(({ id }) => id).join(', ')}`)
  return { groups, all }
}
