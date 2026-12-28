import type { AnimationItem } from 'lottie-web'

const urls = import.meta.glob<string>('./animations/*.json', { query: '?url', import: 'default', eager: true })
const button = document.querySelector<HTMLButtonElement>('#motion')!
const loaded = new Map<Element, { item: AnimationItem; visible: boolean }>()

const saved = localStorage.getItem('motion')
let paused = saved ? saved === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches

function refresh() {
  button.textContent = paused ? 'Play animations' : 'Pause animations'
  for (const { item, visible } of loaded.values()) visible && !paused ? item.play() : item.pause()
}

async function load(container: HTMLElement) {
  const entry = { item: undefined as unknown as AnimationItem, visible: true }
  const url = urls[`./animations/${container.dataset.animation}.json`]
  const [{ default: lottie }, animationData] = await Promise.all([
    import('lottie-web/build/player/lottie_light.min.js'),
    fetch(url).then((response) => response.json()),
  ])
  entry.item = lottie.loadAnimation({ container, animationData, autoplay: false, renderer: 'svg' })
  // While paused, show a frame that explains something instead of the empty start.
  if (paused) entry.item.goToAndStop(entry.item.totalFrames * 0.6, true)
  loaded.set(container, entry)
  refresh()
}

// Animations load shortly before they are on the screen, and play only there.
const requested = new Set<Element>()
const near = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || requested.has(target)) continue
      requested.add(target)
      near.unobserve(target)
      load(target as HTMLElement).then(() => onScreen.observe(target))
    }
  },
  { rootMargin: '300px' },
)
const onScreen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) loaded.get(target)!.visible = isIntersecting
  refresh()
})
for (const container of document.querySelectorAll('[data-animation]')) near.observe(container)

button.hidden = false
button.addEventListener('click', () => {
  paused = !paused
  localStorage.setItem('motion', paused ? 'off' : 'on')
  refresh()
})
refresh()
