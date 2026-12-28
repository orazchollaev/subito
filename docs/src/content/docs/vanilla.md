---
title: Use Subito with plain JavaScript or TypeScript
description: A dev server for sites without a framework. Write JavaScript or TypeScript modules, import npm packages and build a small site.
menu: JS and TypeScript
---

## Set it up

You need one HTML file and one script:

```html
<button>Clicked 0 times</button>
<script type="module" src="/src/main.ts"></script>
```

```ts
// src/main.ts
import './app.css'

const button = document.querySelector('button')!
let clicks = 0
button.onclick = () => {
  button.textContent = `Clicked ${++clicks} times`
}
```

```sh
pnpm subito
```

TypeScript works without a `tsconfig.json`. You can leave out the extension when you import a script, as in `import { label } from './label'`.

## Several pages

Every `.html` file next to `index.html` is a page, in development and in the build. `about.html` opens at `/about.html`.

## Check your types

Subito removes types without checking them, because that is much faster. Your editor shows type errors. To check the whole project, run:

```sh
pnpm add -D typescript
pnpm tsc --noEmit
```

## Keep the state on save

A changed script reloads the page. If it can safely run twice, add this line to it, and Subito runs it again instead:

```ts
import.meta.hot?.accept()
```

[Updates on save](../hot-updates/) explains when that is a good idea.
