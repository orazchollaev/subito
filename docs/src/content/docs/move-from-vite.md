---
title: Move from Vite to Subito
description: What stays the same and what changes when you run a Vite project with Subito. Aliases, env variables, Tailwind and what is not supported.
menu: Move from Vite
---

Subito follows Vite's ideas, so a plain Vue, React or Svelte app needs few changes. You can keep Vite installed and try both.

## What stays the same

- `index.html` in the project folder, with a module script
- Files in `public/` are served from the root
- `import.meta.env.DEV`, `PROD`, `MODE` and `BASE_URL`
- [Variables](../env/) in `.env` files whose names start with `VITE_`
- [Web workers](../web-workers/) and files with `new URL('./file', import.meta.url)`
- `import.meta.hot.accept()` and `import.meta.hot.dispose()`

## What to change

1. Install Subito: `pnpm add -D subito`
2. Copy your aliases to `subito.config.ts`. The path is relative to the project folder:

```ts
export default {
  alias: { '@': 'src' },
}
```

3. For Preact, add `jsx: 'preact'` to the same file.
4. Run `pnpm subito`.

The Vue and Svelte plugins of Vite are not needed. [Tailwind](../css-and-tailwind/) needs no plugin either. Keep the `@tailwindcss/vite` package installed, because Subito uses the compiler that comes with it.

## What does not work

- Vite plugins. Subito takes [esbuild plugins](../other-frameworks/) instead
- React Fast Refresh. A save resets the state of your [React components](../react/)
- SCSS, Less and CSS Modules
- `import.meta.glob`, `?raw`, `?inline` and `?worker`
- `%VITE_NAME%` in HTML
- A proxy for your API
- SvelteKit, Nuxt and other frameworks that are built on Vite

## Which one to choose

Subito is a young learning project with about 1,300 lines of code. Choose it for hobby projects, demos and to see how a dev server works. For a site that people depend on, use Vite.
