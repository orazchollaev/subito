---
title: Use Subito with Preact
description: Run a Preact app with JSX or TSX. One option in subito.config.ts makes JSX compile for Preact in the dev server and in builds.
menu: Preact
---

## Set it up

```sh
pnpm add preact
pnpm add -D subito
```

JSX compiles for React by default. Change that in `subito.config.ts`:

```ts
export default {
  jsx: 'preact',
}
```

```tsx
// src/main.tsx
import { render } from 'preact'
import { App } from './App'

render(<App />, document.querySelector('#app')!)

import.meta.hot?.accept()
```

If your `tsconfig.json` already has `"jsxImportSource": "preact"`, you do not need the config.

## What happens when you save

With `import.meta.hot?.accept()` in `main.tsx`, Subito runs that file again instead of reloading the page. Without it the page reloads. Your changed components can lose their state either way, because Subito does not have Fast Refresh yet.

The types for `import.meta.hot` are the same as [for React](../react/#tell-typescript-about-it).
