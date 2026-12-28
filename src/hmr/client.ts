/** Added to every page. A message is "reload", a stylesheet URL or a script URL to run again. */
export const CLIENT = `<script type="module">
new EventSource('/@subito/events').onmessage = ({ data }) => {
  if (data === 'reload') return location.reload()
  const changed = new URL(data, location.origin).pathname
  // If the new code fails to load, a reload shows the error.
  if (!changed.endsWith('.css')) {
    const onUpdate = window.__subito_accept?.[decodeURIComponent(changed)]
    return import(data).then((module) => onUpdate?.(module)).catch(() => location.reload())
  }
  const links = [...document.querySelectorAll('link[rel=stylesheet]')]
    .filter((link) => new URL(link.href).pathname === changed)
  if (!links.length) return location.reload()
  // A new URL makes the browser fetch the file again.
  for (const link of links) link.href = changed + '?t=' + Date.now()
}
</script>`

/** Added to error pages: there is no running app to update, so always reload. */
export const RELOAD = `<script>new EventSource('/@subito/events').onmessage = () => location.reload()</script>`
