import { useLayoutEffect, useRef } from 'react'

/*
  Scroll effects for one page. Put the returned ref on <main>, then mark elements:
    data-rise    fades up the first time it is seen
    data-p       gets --p, 0 -> 1 while it travels through the screen
    data-stack   (sticky cards) gets --c, 0 -> 1 while the next card slides over it
  Without JavaScript effects (or with reduced motion) everything is simply visible.
*/
const clamp = v => Math.min(1, Math.max(0, v))

export default function useScrollFx() {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const root = ref.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    root.classList.add('fx')
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -8% 0px' })
    root.querySelectorAll('[data-rise]').forEach(el => io.observe(el))

    const tracked = [...root.querySelectorAll('[data-p]')], stack = [...root.querySelectorAll('[data-stack]')]
    let raf = 0
    const update = () => {
      raf = 0
      const vh = window.innerHeight
      const p = tracked.map(el => { const r = el.getBoundingClientRect(); return clamp((vh * 0.85 - r.top) / (r.height + vh * 0.25)) })
      const c = stack.map((el, i) => {
        const next = stack[i + 1]
        if (!next) return 0
        const top = el.getBoundingClientRect().top, h = el.offsetHeight
        return clamp(1 - (next.getBoundingClientRect().top - top) / h)
      })
      tracked.forEach((el, i) => el.style.setProperty('--p', p[i].toFixed(4)))
      stack.forEach((el, i) => el.style.setProperty('--c', c[i].toFixed(4)))
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    return () => { io.disconnect(); cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask) }
  }, [])
  return ref
}

/* onPointerMove handler: stores the pointer position inside the element as --mx / --my (px) and --tx / --ty (-0.5 .. 0.5) */
export function trackPointer(e) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget, r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
  el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px')
  el.style.setProperty('--tx', (x / r.width - 0.5).toFixed(3)); el.style.setProperty('--ty', (y / r.height - 0.5).toFixed(3))
}
