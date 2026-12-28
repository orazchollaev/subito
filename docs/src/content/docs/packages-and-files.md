---
title: Import npm packages, images and JSON
description: What an import gives you in Subito. npm packages, images, fonts, JSON, CSS, files in the public folder and shorter paths with an alias.
menu: Packages and files
animation: imports
---

## What an import gives you

```ts
import { useState } from 'react' // the package
import logo from './logo.svg' // its URL
import data from './data.json' // its data
import './app.css' // loads the stylesheet
```

Any other file gives you its URL, like an image does.

## npm packages

Install a package and import it. You do not have to restart Subito. Restart it after you upgrade a package.

Subito bundles all packages your app uses together, so code they share is loaded once. Packages in the older CommonJS format work too, with named imports.

## Files with a fixed address

Files in `public/` are served from the root and copied to the build as they are. `public/robots.txt` becomes `/robots.txt`. Use it for files that need a certain name.

## Files next to a script

This gives you the address of a file without importing it:

```ts
const sound = new URL('./click.mp3', import.meta.url)
new Audio(sound.href).play()
```

The path must be written directly in the call. The build cannot follow a variable.

## Shorter paths

With an [alias](../config/#shorten-imports-with-alias) you can write `@/ui/Button.vue` instead of `../../ui/Button.vue`.
