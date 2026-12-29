---
title: Updates on save
description: What Subito does when you save a file, when your app keeps its state, and how import.meta.hot.accept() avoids a full page reload.
menu: Updates on save
animation: update
---

Whenever it can, Subito changes only the part of the page that your edit affects. What you typed or clicked elsewhere stays. This is often called hot module replacement, or HMR.

## What happens for each file

| You save | What happens | State |
| --- | --- | --- |
| A CSS file | The stylesheet is swapped | Kept |
| A Vue template or style | The component renders again | Kept |
| A Vue script or a Svelte component | The component is mounted again | Reset in that component |
| A script that reaches `accept()` | The accepting file runs again | Reset in what it renders |
| Anything else | The page reloads | Reset |

## Accept changes in a script

Add this line to a file that can safely run twice, such as the one that renders your app:

```ts
import.meta.hot?.accept()
```

When that file changes, or something it imports, Subito runs it again instead of reloading.

Pass a function to receive the new version of the file:

```ts
export const colors = ['red', 'blue']

import.meta.hot?.accept((updated) => {
  paint(updated.colors)
})
```

A `setInterval` or `addEventListener` at the top level of the file is added again each time it runs. Pass a function to `dispose()` to remove the old one first:

```ts
const timer = setInterval(tick, 1000)

import.meta.hot?.accept()
import.meta.hot?.dispose(() => clearInterval(timer))
```

Subito calls it once, just before the new version of the file runs. Call it in the same file as `accept()`.

In a build, `import.meta.hot` is empty and this code is removed.

## How Subito finds what to update

While it serves your files, Subito remembers which file imports which. After a save it starts at the changed file and goes up through the files that import it. If every way up ends at a file that accepts changes, only those run again. If one does not, the page reloads.
