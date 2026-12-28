---
title: Get started with Subito
description: Install Subito, add an HTML page and a script, and see your changes in the browser the moment you save. You need Node 22.18 or newer.
menu: Get started
animation: request
---

## Install it

Run this in your project folder:

```sh
pnpm add -D subito
```

With npm it is `npm install -D subito`.

If pnpm stops with “Ignored build scripts: esbuild”, run `pnpm approve-builds esbuild` once. Subito uses esbuild to compile your files.

## Add a page and a script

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

## Start it

```sh
pnpm subito
```

With npm it is `npx subito`. Open `http://localhost:3000`, change the text in `main.ts` and save. The page shows it at once.

## Add it to your scripts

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
