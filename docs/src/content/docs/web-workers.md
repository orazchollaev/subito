---
title: Use web workers
description: Move slow work to a web worker so the page stays responsive. Workers can be TypeScript, use npm packages and are bundled in the build.
menu: Web workers
animation: worker
---

## Start a worker

```ts
// src/main.ts
const worker = new Worker(new URL('./count.ts', import.meta.url), {
  type: 'module',
})

worker.onmessage = ({ data }) => console.log(data)
worker.postMessage(1_000_000)
```

```ts
// src/count.ts
self.onmessage = ({ data }) => {
  let sum = 0
  for (let i = 0; i < data; i++) sum += i
  postMessage(sum)
}
```

The page can scroll and answer clicks while the worker counts.

Always pass `type: 'module'`. In the dev server, a worker without it cannot use `import`.

## What the build does

> Builds with workers need Subito 0.2 or newer.

Each worker becomes one file with everything it imports. The build fails with the file name if it cannot find the worker, so you notice before your visitors do.

Write the path directly inside `new URL(…)`. If it is in a variable, the build cannot see it.

## What does not work

- Workers inside npm packages
- A worker that starts itself again
