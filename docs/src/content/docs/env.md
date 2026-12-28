---
title: Use environment variables
description: Read values from .env files with import.meta.env, use different ones in development and production, and keep secrets out of the browser.
menu: Environment variables
animation: env
---

> You need Subito 0.2 or newer.

## Add a variable

Create a `.env` file in the project folder:

```sh
VITE_API_URL=https://api.example.com
DATABASE_PASSWORD=hunter2
```

Read it in any script:

```ts
fetch(import.meta.env.VITE_API_URL + '/songs')
```

The page reloads with the new values when you save the file.

## Which variables your code can see

Only names that start with `SUBITO_` or `VITE_`. In the example above, `import.meta.env.DATABASE_PASSWORD` is `undefined`, so a secret does not end up in your site by accident.

> Everything your code can see, every visitor can see too. Never give a password or a private key one of these names.

These are always there:

| Name | Value |
| --- | --- |
| `import.meta.env.DEV` | `true` in the dev server |
| `import.meta.env.PROD` | `true` in a build |
| `import.meta.env.MODE` | `'development'` or `'production'` |
| `import.meta.env.BASE_URL` | The [`base`](../config/) of a build, `'/'` in the dev server |

Code behind `if (import.meta.env.DEV)` is left out of builds.

## Use different values

If a name is in several places, the last one in this list wins:

1. `.env`
2. `.env.local`
3. `.env.development` in the dev server, `.env.production` in a build
4. `.env.development.local` or `.env.production.local`
5. Variables that are set when the command starts, for example by your host

Add `.env*.local` to `.gitignore` and keep your own values there.

## Tell TypeScript about them

```ts
// src/subito.d.ts
interface ImportMeta {
  env: {
    DEV: boolean
    PROD: boolean
    MODE: string
    BASE_URL: string
    VITE_API_URL: string
  }
}
```
