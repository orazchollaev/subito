const lottie = lottieModule.default

const root = document.documentElement
const button = document.querySelector('#motion')
const animations = new Map()
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches

const refresh = () => {
  button.textContent = paused ? 'Play animations' : 'Pause animations'
  for (const [animation, visible] of animations) visible && !paused ? animation.play() : animation.pause()
}

root.classList.add('animated')

// Only animations on the screen play.
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) animations.set(target.animation, isIntersecting)
  refresh()
})

for (const container of document.querySelectorAll('[data-animation]')) {
  container.animation = lottie.loadAnimation({
    container,
    animationData: lottieAnimations[container.dataset.animation],
    autoplay: false,
  })
  // While paused, show a frame that explains something instead of the empty start.
  if (paused) container.animation.goToAndStop(container.animation.totalFrames * 0.6, true)
  observer.observe(container)
}

button.addEventListener('click', () => {
  paused = !paused
  refresh()
})

// Marks the section being read in the menu.
const menu = document.querySelector('nav')
const reading = new IntersectionObserver(
  (entries) => {
    const section = entries.find(({ isIntersecting }) => isIntersecting)?.target
    if (!section) return
    menu.querySelector('[aria-current]')?.removeAttribute('aria-current')
    const link = menu.querySelector(`[href="#${section.id}"]`)
    link.setAttribute('aria-current', 'true')
    // Only the narrow layout scrolls sideways.
    menu.scrollTo({ left: link.offsetLeft - menu.clientWidth / 2 + link.offsetWidth / 2 })
  },
  { rootMargin: '-25% 0px -70%' },
)
for (const section of document.querySelectorAll('section')) reading.observe(section)
