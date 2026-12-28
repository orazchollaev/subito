---
title: Errors and how to fix them
description: The error messages of Subito and what to do about them, from a port that is in use to a package that cannot be found.
menu: Errors
animation: wrong-note
---

## Where you see them

A mistake in your code shows up in the terminal with the file, the line and the code around it. If a page cannot start because of it, the browser shows the message too. Fix it, save, and the app comes back.

## Port 3000 is already in use

Another program uses the port. Often it is Subito in another terminal. Stop it, or choose another port:

```sh
pnpm subito --port 4000
```

## Could not resolve "…"

Subito cannot find what you import.

- For a package: install it, and check the spelling
- For a file: check the path and upper and lower case. macOS and Windows ignore the case, Linux does not
- For a path such as `@/app`: add the [alias](../config/#shorten-imports-with-alias)

## Does not provide an export named "…"

The browser shows this in its console. The file or package exists, but has no export with that name. Check the spelling, and whether you need a default import without braces.

## This CSS uses Tailwind 4

Your stylesheet has a Tailwind rule, but its compiler is not installed. See [Add Tailwind CSS](../css-and-tailwind/#add-tailwind-css).

## Unknown option in subito.config.ts

The name in the message is not an option. Compare it with the [list](../config/#all-options).

## Forbidden

You opened Subito by the name of a computer. Use `localhost` or the IP address, or set that name as `host`. Subito refuses unknown names so that other websites cannot read your files through your browser.

## Ignored build scripts: esbuild

This message comes from pnpm, which asks before a package may run a script during installation. Run `pnpm approve-builds esbuild` once.

## dist does not look like a build

There is a `dist` folder without an `index.html`. Subito does not delete it, because it may be yours. Move it or delete it, then build again.
