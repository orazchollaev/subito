---
title: Put your site online
description: Deploy a Subito site to GitHub Pages, Netlify, Vercel or Cloudflare Pages. Build command, output folder, subfolders and client-side routes.
menu: Deploy
animation: deploy
---

## Settings for any host

| Setting | Value |
| --- | --- |
| Build command | `pnpm subito build` |
| Output folder | `dist` |
| Node version | 22.18 or newer |

These are all that Netlify, Vercel and Cloudflare Pages need. If they ask for a framework, choose “none” or “other”.

## GitHub Pages

A project page lives in a subfolder with the name of its repository. Tell Subito about it:

```ts
// subito.config.ts
export default {
  base: '/my-repo/',
}
```

In your repository, open **Settings**, then **Pages**, and choose **GitHub Actions** as the source. Then add this file:

```yaml
# .github/workflows/pages.yml
name: pages
on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: pnpm install --frozen-lockfile
      - run: pnpm subito build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - uses: actions/deploy-pages@v4
```

Every push to `main` now updates your site.

## Client-side routes

If your app has its own pages such as `/about`, a visitor who opens that address asks your host for a file that does not exist. Tell the host to answer with `index.html`. The dev server already does.

On Netlify and Cloudflare Pages, add `public/_redirects`:

```text
/* /index.html 200
```

GitHub Pages has no such setting. Use a router with `#` in its addresses there, such as `createWebHashHistory()` in Vue Router.
