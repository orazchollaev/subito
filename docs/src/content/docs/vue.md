---
title: Use Subito with Vue
description: Run a Vue 3 app without a plugin. Single file components, script setup, scoped styles, TypeScript, Vue Router and Pinia work with Subito.
menu: Vue
animation: update
---

## Set it up

```sh
pnpm add vue
pnpm add -D subito
```

```html
<div id="app"></div>
<script type="module" src="/src/main.ts"></script>
```

```ts
// src/main.ts
import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')
```

Import Vue files with their `.vue` extension. There is nothing to configure. Subito uses the compiler from your own `vue` package, so the versions always match.

## What happens when you save

| You change | What happens | State |
| --- | --- | --- |
| The template or style | The component renders again | Kept |
| The script | The component is mounted again | Reset in that component |

A Pinia store keeps its state in both cases, because the store itself did not change.

## Router, Pinia and i18n

Vue Router, Pinia and vue-i18n are normal packages. Install and import them. Pages loaded with `() => import('./Page.vue')` become separate files in the build.

## Styles

Plain and scoped `<style>` blocks work, with several blocks per file. For Tailwind's `@apply`, see [CSS and Tailwind](../css-and-tailwind/#use-apply-in-vue).

Not supported: `<style lang="scss">`, `<style module>` and `src="…"` on any block.

## Check your types

Subito removes types without checking them. Run `vue-tsc` for that:

```sh
pnpm add -D vue-tsc typescript
pnpm vue-tsc --noEmit
```
