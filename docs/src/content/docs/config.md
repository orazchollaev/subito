---
title: Configure Subito
description: Every option of subito.config.ts with its default. Set the port, network access, import aliases, JSX, the base folder and esbuild plugins.
menu: Configuration
animation: faders
---

## Create the file

Most projects need no config. If yours does, create `subito.config.ts` in the project folder and add only what you want to change. Restart Subito after a change.

```ts
// subito.config.ts
export default {
  port: 4000,
  alias: { '@': 'src' },
}
```

A misspelled option stops Subito with a message, so a typo does not go unnoticed.

## All options

| Option | What it does | Default |
| --- | --- | --- |
| `port` | The port of the dev server | `3000` |
| `host` | `true` lets your whole network open the page. A text such as `'192.168.1.20'` listens only on that address | `false` |
| `alias` | Import shortcuts, relative to the project folder | `{}` |
| `jsx` | The package that JSX compiles to | `'react'` |
| `base` | The folder the built site lives in | `'/'` |
| `plugins` | esbuild plugins | `[]` |

## Shorten imports with alias

With `alias: { '@': 'src' }`, `@/app/store` means `src/app/store`. It works in scripts, in CSS and in Vue files. Tell your editor about it in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

## Choose the JSX package

JSX compiles for React by default. For Preact, set `jsx: 'preact'`. If your `tsconfig.json` has `jsxImportSource`, that one is used.

## Host the site in a subfolder

`base` starts and ends with a slash, as in `'/my-app/'`. Only builds use it. The dev server always runs at `/`. See [Put your site online](../deploy/).
