import { useEffect, useRef } from 'react'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* The big title. A UFO glides after the mouse (or patrols by itself) and its beam colours the letters it touches. */
export default function Searchlight({ children }) {
  const root = useRef(null)
  useEffect(() => {
    const el = root.current
    if (still()) return
    let raf = 0, last = 0, x = -0.2, v = 0, mouse = null, clock = 0
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      clock += dt
      const goal = mouse ?? 0.5 + Math.sin(clock * 0.55) * 0.36
      const before = x
      x += (goal - x) * (1 - Math.exp(-3.2 * dt))
      if (dt) v += ((x - before) / dt - v) * (1 - Math.exp(-6 * dt))
      el.style.setProperty('--x', (x * el.clientWidth).toFixed(1) + 'px')
      el.style.setProperty('--lean', Math.max(-16, Math.min(16, v * 22)).toFixed(2) + 'deg')
      raf = requestAnimationFrame(frame)
    }
    const move = e => { if (e.pointerType === 'mouse') { const r = el.getBoundingClientRect(); mouse = (e.clientX - r.left) / r.width } }
    const leave = () => { mouse = null }
    // only fly while the title is on screen
    const io = new IntersectionObserver(seen => {
      cancelAnimationFrame(raf)
      if (seen.at(-1).isIntersecting) { last = performance.now(); raf = requestAnimationFrame(frame) }
    })
    io.observe(el)
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [])
  const words = children.split(' ').map((w, i) => <span className="drop" key={i}><span style={{ '--n': i }}>{w}</span></span>)
  return (
    <div className="search" ref={root}>
      <h1><span className="sr-only">{children}</span><span aria-hidden="true">{words}</span></h1>
      <div className="search-lit" aria-hidden="true"><p>{words}</p></div>
      <img className="search-ufo" src="/ufo.webp" alt="" />
    </div>
  )
}
