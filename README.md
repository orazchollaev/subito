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

## Help with Subito

Bug reports, fixes and ideas are welcome. [CONTRIBUTING.md](https://github.com/orazchollaev/subito/blob/main/CONTRIBUTING.md) shows how to set it up, and the [good first issues](https://github.com/orazchollaev/subito/labels/good%20first%20issue) are a good place to start.

## Release

```
pnpm release         # new version on npm and GitHub, with shipeasy
pnpm release:create  # the same for create-subito, after Subito itself
```

The templates of `create-subito` are copies of the playgrounds, made when it is packed. Try it with `pnpm --filter create-subito start`.
