---
title: Add other frameworks with esbuild plugins
description: Subito compiles with esbuild, so an esbuild plugin can add a framework or a file type that Subito does not know. See how to add one.
menu: Other frameworks
animation: frameworks
---

## Add a plugin

Install an esbuild plugin and put it in `subito.config.ts`:

```ts
import { somePlugin } from 'some-esbuild-plugin'

export default {
  plugins: [somePlugin()],
}
```

Your plugins run before the ones that Subito brings, in the dev server and in builds.

## What plugins can change

- Script files: `.js`, `.jsx`, `.ts`, `.tsx`, `.vue`, `.svelte` and their `.mjs` and `.cjs` forms
- npm packages, while Subito bundles them

They cannot add new file extensions to the dev server.
