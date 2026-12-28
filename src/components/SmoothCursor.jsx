import { useEffect, useRef } from 'react'

const TRAIL = 5
/* pixel arrow, one string per row: # outline, o fill */
const ARROW = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oooooo#', '#oooo###', '#o##o#', '##.#oo#', '#...#o#', '.....##']

/* Site-wide mouse cursor: a pixel arrow that glides after the mouse, with pixels that blur out behind it. The Work page uses its target lock instead. */
export default function SmoothCursor() {
  const root = useRef(null)
  useEffect(() => {
    const html = document.documentElement
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = root.current, arrow = el.querySelector('svg'), dots = [...el.querySelectorAll('i')]
    const m = { x: 0, y: 0 }, a = { x: 0, y: 0 }, pts = dots.map(() => ({ x: 0, y: 0 }))
    let raf = 0, last = 0, seen = false

    const place = (node, p, scale) => { node.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})` }
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const follow = (p, to, speed) => { const k = 1 - Math.exp(-speed * dt); p.x += (to.x - p.x) * k; p.y += (to.y - p.y) * k }
      follow(a, m, 26); place(arrow, a, 1)
      let prev = a, still = Math.hypot(m.x - a.x, m.y - a.y) < 0.1
      pts.forEach((p, i) => {
        follow(p, prev, 17 - i * 1.5)
        const gap = Math.hypot(a.x - p.x, a.y - p.y)
        place(dots[i], p, 1 - i * 0.12); dots[i].style.opacity = Math.min(0.75 - i * 0.12, gap / 60).toFixed(3)   // the trail only shows while moving
        if (gap > 0.3) still = false
        prev = p
      })
      raf = still ? 0 : requestAnimationFrame(loop)                      // sleeps when the mouse rests
    }
    const move = e => {
      if (e.pointerType !== 'mouse') return
      m.x = e.clientX; m.y = e.clientY
      if (!seen) { seen = true; for (const p of [a, ...pts]) { p.x = m.x; p.y = m.y } html.classList.add('cursor-on') }
      el.classList.add('on')
      el.classList.toggle('hot', !!e.target.closest?.('a, button, [role="button"], .warn-overlay'))
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) }
    }
    const down = () => el.classList.add('down'), up = () => el.classList.remove('down'), leave = () => el.classList.remove('on')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    html.addEventListener('mouseleave', leave)
    return () => {
      cancelAnimationFrame(raf); html.classList.remove('cursor-on')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up)
      html.removeEventListener('mouseleave', leave)
    }
  }, [])

  return (
    <div className="cursor" ref={root} aria-hidden="true">
      {Array.from({ length: TRAIL }, (_, i) => <i key={i} style={{ '--b': i * 0.9 + 'px' }} />)}
      <svg viewBox="0 0 8 13" shapeRendering="crispEdges">
        <g>{ARROW.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={x + '-' + y} className={c === 'o' ? 'fill' : 'line'} x={x} y={y} width="1" height="1" />)))}</g>
      </svg>
    </div>
  )
}
