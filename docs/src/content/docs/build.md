---
title: Build your site
description: Run subito build to get small, finished files in dist. Learn what is bundled, how file names work and what happens when a build fails.
menu: Build
animation: build
---

## Run it

```sh
pnpm subito build
```

This writes your site to `dist/`. You can put that folder on any static host. Subito is not needed there.

## What it does

- Bundles your scripts and stylesheets and makes them smaller
- Splits code that you load with `import('./page')` into files of its own
- Puts the styles of Vue and Svelte components into CSS files
- Gives files names such as `main-IY3EZJYS.js`. The name changes when the content does, so browsers can keep them for a long time
- Copies `public/` as it is

Every `.html` file next to `index.html` becomes a page.

The code is written for browsers that support ES2022. That includes every major browser since 2022.

## Try the result

The files need a web server and do not work when you open `index.html` from disk. Any static server will do:

```sh
pnpm dlx serve dist
```

## When a build fails

You see the file, the line and the code around it. The last build in `dist/` stays as it was, so a failed build never leaves you with half a site.

If `dist/` holds something that is not a build, Subito stops instead of deleting it.

## What it leaves out

- `srcset` in HTML. Use `src`, or put those images in `public/`
- `import` in inline scripts. Move the script to a file

Next: [put it online](../deploy/).
