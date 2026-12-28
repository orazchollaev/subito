---
title: What Subito does not do
description: The limits of Subito today. No Fast Refresh for React, no SCSS or CSS Modules, no server rendering, and when to use Vite instead.
menu: Limits
---

Subito is a young learning project and wants to stay small. For a site that people depend on, use Vite.

## Missing for now

- Fast Refresh, so React and Preact components lose their state on save
- CSS Modules
- A proxy for your API
- A cleanup hook for `import.meta.hot`
- `srcset` in builds
- `import` in inline scripts, in builds
- `src="…"` on Vue blocks

## Not planned

- **SCSS and Less.** CSS has variables and nesting of its own now
- **Server rendering.** Subito builds sites that run in the browser
- **A plugin system of its own.** It takes [esbuild plugins](../other-frameworks/)
- **Type checking.** `tsc`, `vue-tsc` and `svelte-check` do that well

## What Subito never serves

Hidden files such as `.env`, and anything outside the project folder, even when you use `--host`.

## Something else is missing

[Open an issue on GitHub](https://github.com/orazchollaev/subito/issues) and describe what you tried to do.
