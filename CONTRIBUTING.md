# Contributing to Subito

Thank you for helping! Small fixes, bug reports, better docs and questions are all welcome. If this is your first pull request, look for the [good first issue](https://github.com/orazchollaev/subito/labels/good%20first%20issue) label.

## Before you start

- **Found a bug?** [Open an issue](https://github.com/orazchollaev/subito/issues/new/choose) with the steps to see it.
- **Want a new feature?** Open an issue first, so that nobody writes code that does not fit. Subito wants to stay small enough to read in an evening. The [limits page](https://orazchollaev.github.io/subito/docs/limits/) lists what is missing and what is not planned.
- **Want to take an issue?** Leave a comment there, so that two people do not work on the same thing.

## Set it up

You need Node 24 or newer and pnpm 12.

```
git clone https://github.com/orazchollaev/subito.git
cd subito
pnpm install
pnpm dev             # Preact example, also dev:react, dev:vue, dev:svelte, dev:vanilla
```

The source runs as it is, without a build step. After a change in `src/`, stop `pnpm dev` and start it again.

## Find your way

| Folder | What is in it |
| --- | --- |
| `src/server` | Answers the requests of the browser |
| `src/compile` | Turns Vue, Svelte, TypeScript, CSS and npm packages into something the browser runs |
| `src/hmr` | Watches files and decides what to update after a save |
| `src/build` | `subito build` |
| `test` | One file for each area, with the test runner of Node |
| `playground*` | Small apps to try things in, and the templates of `pnpm create subito` |
| `create-subito` | The package behind `pnpm create subito` |
| `docs` | The site, a separate Astro project |

[How it works](https://orazchollaev.github.io/subito/docs/how-it-works/) follows one request from start to end. It is the best page to read first.

## Check your change

```
pnpm typecheck
pnpm test
```

- Add a test when you fix a bug or add behavior. It should fail without your change.
- Try it in a playground too, both with `pnpm dev` and with `node src/bin.ts build playground`.
- If users will notice the change, update the page in `docs/src/content/docs`.
- Please ask before you add a dependency. Subito has three.

GitHub runs the same checks on Linux, macOS and Windows.

## Change the site

```
pnpm -C docs install
pnpm dev:docs            # opens on port 3001
pnpm -C docs build       # also checks every link
pnpm -C docs animations  # draws the animations again
pnpm -C docs brand       # draws the logo files again
```

## Send it

1. Make a branch and keep it to one topic.
2. Start each commit message with what it is, in simple English. The changelog is made from these.
   - `feat: add a proxy for APIs`
   - `fix: reload when a file is deleted`
   - `docs: explain base`
3. Open a pull request and say what changes and how you tried it.

You do not need to change the version or `CHANGELOG.md`. That happens at release.

Your code will be under the [MIT license](LICENSE), like the rest of Subito.
