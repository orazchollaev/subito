---
title: Get started with Subito
description: Create a project with pnpm create subito, or add Subito to one you have. Save a file and see it change at once. You need Node 22.18 or newer.
menu: Get started
animation: request
---

## Start a new project

```sh
pnpm create subito
```

It asks for a folder and what you want to use: plain JS and TypeScript, React, Preact, Vue or Svelte. Then it can install everything and start the server for you.

With npm it is `npm create subito`. To skip the questions, answer them in the command:

```sh
pnpm create subito my-app --template vue
```

npm needs two extra dashes: `npm create subito my-app -- --template vue`. The templates are `vanilla`, `react`, `preact`, `vue` and `svelte`.

## Add it to a project you have

Run this in your project folder:

```sh
pnpm add -D subito
```

With npm it is `npm install -D subito`.

If pnpm stops with “Ignored build scripts: esbuild”, run `pnpm approve-builds esbuild` once. Subito uses esbuild to compile your files.

### Add a page and a script

A project needs an `index.html` with a module script. That script imports everything else.

```html
<!doctype html>
<title>My app</title>
<div id="app"></div>
<script type="module" src="/src/main.ts"></script>
```

```ts
// src/main.ts
const app = document.querySelector('#app')!
app.textContent = 'Hello from Subito'
```

### Start it

```sh
pnpm subito
```

With npm it is `npx subito`. Open `http://localhost:3000`, change the text in `main.ts` and save. The page shows it at once.

### Add it to your scripts

```json
{
  "scripts": {
    "dev": "subito",
    "build": "subito build"
  }
}
```

Now `pnpm dev` starts the server and `pnpm build` [writes the finished site](./build/).

## Where to go next

- Use a framework: [Vue](./vue/), [React](./react/), [Preact](./preact/) or [Svelte](./svelte/)
- Style your app with [CSS and Tailwind](./css-and-tailwind/)
- [Open it on your phone](./phone/)
- Already using Vite? See [what changes](./move-from-vite/)
