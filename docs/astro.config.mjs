import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

const ink = '#1d1a4b', yellow = '#f8cb2e', lilac = '#c9c4ff', coral = '#ffa58f'

export default defineConfig({
  site: 'https://orazchollaev.github.io',
  base: '/subito',
  trailingSlash: 'always',
  server: { port: 3001, host: true },
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      theme: {
        name: 'subito',
        type: 'dark',
        colors: { 'editor.background': ink, 'editor.foreground': '#ffffff' },
        tokenColors: [
          { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: lilac } },
          { scope: ['string', 'markup.inline.raw'], settings: { foreground: yellow } },
          { scope: ['keyword', 'storage', 'entity.name.tag', 'constant.language'], settings: { foreground: coral } },
        ],
      },
    },
  },
})
