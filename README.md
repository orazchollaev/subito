# subito

<a href="https://orazchollaev.github.io/subito/"><img src="https://orazchollaev.github.io/subito/brand/banner.svg" alt="Subito" /></a>

A tiny dev server and build tool, written to learn how Vite works.

```
pnpm create subito   # asks for a folder and a stack, then makes the project
```

Or add it to a project you have:

```
pnpm add -D subito
pnpm subito          # serves your project on http://localhost:3000
pnpm subito build    # writes the finished site to dist/
```

You need Node 22.18 or newer and an `index.html` with a module script. To use another folder, add its name: `pnpm subito my-app`.

If pnpm stops with "Ignored build scripts: esbuild", run `pnpm approve-builds esbuild` once.

Add `--port 4000` for another port and `--host` to open the page from other devices on your network.

Works with plain JS and TS, React, Preact, Vue and Svelte 5. Other frameworks can be added with esbuild plugins. Tailwind 4, web workers and `import.meta.env` need no plugin. Files are compiled per request, npm packages are bundled in memory, and saves update the page without a reload where possible. The [docs](https://orazchollaev.github.io/subito/) explain how.

Not supported yet: Fast Refresh for React and Preact, `dispose`, SCSS, CSS modules, `src` on Vue blocks and npm imports in inline scripts.

## Work on Subito

```
pnpm install
pnpm dev             # Preact example, also dev:react, dev:vue, dev:svelte, dev:vanilla
pnpm dev:docs        # the site on port 3001, first run: pnpm -C docs install
pnpm -C docs brand   # draws all logo files again
pnpm test            # needs Node 24 or newer
pnpm release         # new version on npm and GitHub, with shipeasy
pnpm release:create  # the same for create-subito, after Subito itself
```

`pnpm create subito` lives in `create-subito/`. Its templates are copies of the playgrounds, made when it is packed. Try it with `pnpm --filter create-subito start`.

The source runs as it is during development. `pnpm build` turns it into JS in `lib/`, because Node does not run TypeScript from `node_modules`.

## Code

```
src/
  bin.ts        the subito command
  config.ts     reads subito.config.ts
  output.ts     what the terminal shows
  paths.ts      import path ↔ file ↔ URL
  server/       answers requests
    server.ts     connects all parts, start reading here
    handler.ts    decides what each URL is
    html.ts       index.html and error pages
  compile/      turns project files into JS for the browser
    script.ts     every script file, rewrites imports
    esbuild.ts    settings all builds share
    vue.ts        .vue → one module
    svelte.ts     .svelte → module
    assets.ts     imported CSS, JSON and images → module
    deps.ts       npm packages
    commonjs.ts   named imports for packages such as React
    styles.ts     stylesheets and component styles
    tailwind.ts   Tailwind → CSS
    env.ts        .env files → import.meta.env
    urls.ts       workers and files from new URL()
  build/        writes the finished site to dist/
    build.ts      bundles, names and writes the files
    html.ts       finds and replaces the files a page uses
  hmr/          updates open pages after a save
    watch.ts      which files changed
    graph.ts      who imports whom
    updates.ts    changed files → messages
    browsers.ts   sends messages to the pages
    client.ts     receives them in the page
```

`server` uses `compile` and `hmr`, `build` uses `compile`. Those two do not know about `server` or `build`.

The site in `docs/` is a separate Astro project. `pnpm -C docs animations` draws its small animations again.

## Config

Optional `subito.config.ts` in the project folder. These are the defaults. Restart after changing it.

```ts
export default {
  port: 3000,
  host: false, // true: other devices on your network can open it
  alias: {}, // { '@': 'src' }
  jsx: 'react', // or 'preact'
  base: '/', // the folder the built site lives in
  plugins: [], // esbuild plugins
}
```
