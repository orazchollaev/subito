/** Added to every page. A message is "reload", a stylesheet URL or a script URL to run again. */
export const CLIENT = `<script type="module">
new EventSource('/@subito/events').onmessage = ({ data }) => {
  if (data === 'reload') return location.reload()
  const changed = new URL(data, location.origin).pathname
  // If the new code fails to load, a reload shows the error.
  if (!changed.endsWith('.css')) {
    const file = decodeURIComponent(changed)
    const onUpdate = window.__subito_accept?.[file]
    // Runs once: the new version registers its own cleanup.
    const cleanup = window.__subito_dispose?.[file]
    delete window.__subito_dispose?.[file]
    return Promise.resolve().then(() => cleanup?.()).then(() => import(data))
      .then((module) => onUpdate?.(module)).catch(() => location.reload())
  }
  const links = [...document.querySelectorAll('link[rel=stylesheet]')]
    .filter((link) => new URL(link.href).pathname === changed)
  // A new URL makes the browser fetch the file again.
  for (const link of links) link.href = changed + '?t=' + Date.now()
}
</script>`

/** Added to error pages: there is no running app to update, so always reload. */
export const RELOAD = `<script>new EventSource('/@subito/events').onmessage = () => location.reload()</script>`
