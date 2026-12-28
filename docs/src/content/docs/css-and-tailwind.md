---
title: CSS and Tailwind
description: Import stylesheets, use fonts and CSS from npm packages, and add Tailwind CSS 4 to a Subito project without a plugin.
menu: CSS and Tailwind
animation: styles
---

## Add a stylesheet

Link it in your HTML, or import it in a script:

```ts
import './app.css'
```

A stylesheet can import others, also from npm packages:

```css
@import '@fontsource/inter/400.css';
@import './buttons.css';

body {
  font-family: Inter, sans-serif;
  background: url('./paper.png');
}
```

When you save any of these files, the stylesheet is swapped without a reload.

> Importing packages inside CSS needs Subito 0.2 or newer, and so does Tailwind.

## Add Tailwind CSS

Subito supports Tailwind 4. Install it with the package that holds its compiler:

```sh
pnpm add -D tailwindcss @tailwindcss/postcss
```

Then import it in your stylesheet:

```css
@import 'tailwindcss';

@theme {
  --color-brand: #3b2fc4;
}
```

That is all. There is no plugin and no PostCSS config. Classes such as `text-brand` work in every file of your project, and a new class is there as soon as you save.

If you come from Vite, keep `@tailwindcss/vite` installed. It holds the same compiler, so you do not need `@tailwindcss/postcss`.

## Use @apply in Vue

A `<style>` block is compiled on its own. Point it at your stylesheet first, so it knows your theme:

```vue
<style scoped>
@reference '../app.css';

.title {
  @apply text-xl font-bold;
}
</style>
```

## What does not work

SCSS, Less and CSS Modules. Modern CSS covers much of what they are used for: browsers support variables and nesting directly.
