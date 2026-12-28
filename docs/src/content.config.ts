import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const docs = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/docs' }),
  schema: z.object({
    /** The heading of the page, and its title in search results. */
    title: z.string().max(60),
    /** The text in search results. */
    description: z.string().min(70).max(160),
    menu: z.string(),
    animation: z.string().optional(),
  }),
})

export const collections = { docs }
