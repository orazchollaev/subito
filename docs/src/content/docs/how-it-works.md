---
title: How a dev server works
description: Follow one page through Subito. How a dev server uses browser modules, compiles files on request, bundles npm packages and sends updates.
menu: How it works
animation: request
---

Subito was written to learn how tools like Vite work. This page explains the ideas, and the source shows them in about 1,300 lines.

## The browser asks for each file

Browsers understand `import`. A dev server can use that instead of building one large file first:

1. The browser requests `/`. Subito bundles the npm packages your scripts use and returns `index.html`.
2. The browser requests `/src/main.tsx`. Subito compiles it to JavaScript and rewrites its imports.
3. The browser requests each of those imports, until every file is loaded.

Only files that the page needs are compiled. That is why the server starts fast, no matter how large the project is.

## Imports become addresses

A browser does not know what `'preact'` means, or that `./counter` is a `.tsx` file. So Subito changes the imports:

```ts
// you write
import { render } from 'preact'
import { Counter } from './counter'

// the browser gets
import { render } from "/@dep/preact.js"
import { Counter } from "/src/counter.tsx"
```

Your files on disk never change. To watch it happen, open the Network tab in your browser's dev tools and reload.

## Packages are bundled

Some npm packages consist of hundreds of small files, and many use the older CommonJS format that browsers cannot read. Subito bundles all packages of your app with esbuild and keeps the result in memory.

They are bundled together, not one by one. Otherwise `preact` and `preact/hooks` would each bring a copy of the same code, and hooks would stop working.

## Updates travel over one open connection

Every page keeps a connection to Subito open. After a save, Subito sends the address of what to load again. The browser runs each address only once, so a changed file gets a new one, such as `/src/counter.tsx?t=1735387200`.

[Updates on save](../hot-updates/) describes how it decides between an update and a reload.

## Read the source

Start with [`src/server/server.ts`](https://github.com/orazchollaev/subito/blob/main/src/server/server.ts), which connects everything else.

| Folder | What it does |
| --- | --- |
| `src/server` | Answers requests and decides what each address is |
| `src/compile` | Turns your files and npm packages into code for the browser |
| `src/hmr` | Watches files and tells open pages what changed |
| `src/build` | Writes the finished site |
