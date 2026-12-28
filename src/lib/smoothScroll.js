import Lenis from 'lenis'

let lenis = null

/* Buttery smooth mouse-wheel / trackpad scrolling on every page (touch screens keep their native scrolling). */
export function startSmoothScroll() {
  if (lenis || typeof window === 'undefined') return lenis
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true })
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)

  // pause the smoothing while the menu or the warning video has the page locked
  const root = document.documentElement
  let stopped = false
  new MutationObserver(() => {
    const want = root.classList.contains('lock')
    if (want !== stopped) { stopped = want; want ? lenis.stop() : lenis.start() }
  }).observe(root, { attributes: true, attributeFilter: ['class'] })
  return lenis
}

/* where the page will be once the glide has finished */
export const scrollGoal = () => (lenis && lenis.isScrolling === 'smooth' ? lenis.targetScroll : window.scrollY)

export function glideTo(el) { lenis ? lenis.scrollTo(el, { duration: 1.3 }) : el.scrollIntoView() }

/* jump to a scroll position right away (used when a new page opens) */
export function jumpTo(y) {
  if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }) }   // resize: measure the new page first
  else window.scrollTo(0, y)
}
