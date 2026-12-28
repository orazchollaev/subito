---
title: The subito command
description: All commands and flags of Subito. Start the dev server, build your site, choose a port and open the page to your network.
menu: Command line
animation: terminal
---

## Commands

| Command | What it does |
| --- | --- |
| `subito` | Starts the dev server for this folder |
| `subito my-app` | Starts it for another folder |
| `subito build` | Writes the finished site to `dist/` |
| `subito build my-app` | Does that for another folder |

`subito dev` does the same as `subito`. If the package is installed in your project, run the command as `pnpm subito` or `npx subito`.

## Flags

| Flag | What it does |
| --- | --- |
| `--port 4000` | Uses another port. The default is 3000 |
| `--host` | Lets [other devices](../phone/) on your network open the page |
| `--help`, `-h` | Shows the commands and flags |
| `--version`, `-v` | Shows the installed version |

Flags win over the [config file](../config/).

## What the signs mean

While the server runs, it prints one line per save:

```text
  16:13:21  ♪ src/Counter.vue
  16:13:40  ♫ index.html
```

- ♪ means one part of the page changed in place
- ♫ means the page reloaded

After a build, each file gets a line with a note on it. The further right the note, the larger the file.
