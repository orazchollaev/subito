---
title: Use Subito with React
description: Run a React app with JSX or TSX and no configuration. Learn what a save does to your components and how to avoid full page reloads.
menu: React
---

## Set it up

```sh
pnpm add react react-dom
pnpm add -D subito
```

```html
<div id="app"></div>
<script type="module" src="/src/main.tsx"></script>
```

```tsx
// src/main.tsx
import { createRoot, type Root } from 'react-dom/client'
import { App } from './App'

const container = document.querySelector('#app') as Element & { root?: Root }
container.root ??= createRoot(container)
container.root.render(<App />)

import.meta.hot?.accept()
```

JSX needs no `import React`.

## What happens when you save

The last line of `main.tsx` tells Subito that the file can run again. When a component changes, `main.tsx` renders the app again without reloading the page. React allows only one root per element, so the code keeps the first one and uses it again.

Without that line the page reloads.

> A changed component and everything inside it lose their state either way. Subito does not have React Fast Refresh yet.

Stylesheets are swapped in place, so changing CSS keeps the state.

## Tell TypeScript about it

Create `src/subito.d.ts`:

```ts
declare module '*.css'

interface ImportMeta {
  hot?: {
    accept(onUpdate?: (module: any) => void): void
    dispose(cleanup: () => void): void
  }
}
```
