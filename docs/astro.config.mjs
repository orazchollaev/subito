import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

const ink = '#15171f', lime = '#c6ff3d', mist = '#a9aebb', bright = '#7fe0c3'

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
          { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: mist } },
          { scope: ['string', 'markup.inline.raw'], settings: { foreground: lime } },
          { scope: ['keyword', 'storage', 'entity.name.tag', 'constant.language'], settings: { foreground: bright } },
        ],
      },
    },
  },
})
