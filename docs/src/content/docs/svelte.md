---
title: Use Subito with Svelte 5
description: Run a Svelte 5 app without a plugin. Components, runes in .svelte.ts files, TypeScript and scoped styles work in development and builds.
menu: Svelte
---

## Set it up

```sh
pnpm add svelte
pnpm add -D subito
```

```html
<div id="app"></div>
<script type="module" src="/src/main.ts"></script>
```

```ts
// src/main.ts
import { mount } from 'svelte'
import App from './App.svelte'

mount(App, { target: document.querySelector('#app')! })
```

There is nothing to configure. Subito uses the compiler from your own `svelte` package.

## Which files work

| File | What it holds |
| --- | --- |
| `.svelte` | Components, also with `<script lang="ts">` |
| `.svelte.js` and `.svelte.ts` | Runes outside components, such as shared state |

## What happens when you save

The changed component is replaced where it stands and starts with fresh state. The rest of the page stays.

## What does not work

- SvelteKit, because it is built on Vite
- Preprocessors, so `<style>` must be plain CSS. Tailwind classes in the markup work, `@apply` does not

Subito does not check types. Use `svelte-check` for that.
