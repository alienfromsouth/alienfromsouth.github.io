import { useEffect, useRef } from 'react'
import createUfo from '../lib/spinningUfo.js'

/* The turning UFO as a plain element: set its width from CSS (.spin-ufo). Only draws while it is on screen. */
export default function SpinUfo({ speed = 1.7 }) {
  const root = useRef(null), skin = useRef(null)
  useEffect(() => {
    const ufo = createUfo(skin.current, '/ufo.webp')
    if (!ufo) return                                     // no WebGL: the still picture stays
    root.current.classList.add('round')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, last = 0, angle = 0
    const frame = now => {
      if (!still) angle += Math.min(0.05, (now - last) / 1000) * speed
      last = now
      ufo.draw(angle, still ? 0 : speed)
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(seen => {
      cancelAnimationFrame(raf)
      if (seen.at(-1).isIntersecting) { last = performance.now(); raf = requestAnimationFrame(frame) }
    })
    io.observe(root.current)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [speed])
  return <span className="spin-ufo" ref={root}><img src="/ufo.webp" alt="" width="573" height="147" draggable="false" /><canvas ref={skin} /></span>
}
