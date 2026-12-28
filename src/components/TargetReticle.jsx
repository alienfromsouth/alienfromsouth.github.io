import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/*
  A fighter-jet style targeting HUD that follows the mouse. The brackets chase the pointer with a little lag,
  the crosshair lines slide through the screen, and when you point at something with a  data-target="NAME"
  attribute the brackets snap around it and show LOCKED.
*/
export default function TargetReticle() {
  const root = useRef(null), box = useRef(null), tag = useRef(null)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduce) return                                // phones/tablets and reduced motion: normal cursor
    const el = root.current, b = box.current, tg = tag.current, html = document.documentElement
    html.classList.add('reticle-on')
    const s = { px: 0, py: 0, lx: 0, ly: 0, cx: 0, cy: 0, w: 64, h: 64, r: 0, lock: null }
    let raf = 0, seen = false, n = 0, last = performance.now()

    const move = e => {
      s.px = e.clientX; s.py = e.clientY
      if (!seen) { seen = true; s.cx = s.lx = s.px; s.cy = s.ly = s.py; el.classList.add('on') }
      s.lock = e.target.closest ? e.target.closest('[data-target]') : null
    }
    const leave = () => el.classList.remove('on')
    const enter = () => seen && el.classList.add('on')

    const loop = now => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now
      const k = 1 - Math.exp(-13 * dt), kl = 1 - Math.exp(-24 * dt)      // same glide on every screen, 60 Hz or 144 Hz
      let tcx = s.px, tcy = s.py, tw = 64, th = 64, tr = 0
      if (s.lock && s.lock.isConnected) {                      // locked: wrap the brackets around the target
        const r = s.lock.getBoundingClientRect()
        tcx = r.left + r.width / 2; tcy = r.top + r.height / 2; tw = r.width + 28; th = r.height + 18
        if (s.lock.dataset.angle) {                            // tilted target: tilt the brackets with it
          tr = +s.lock.dataset.angle; tw = s.lock.offsetWidth + 30; th = s.lock.offsetHeight + 30
        }
      } else s.lock = null
      s.cx += (tcx - s.cx) * k; s.cy += (tcy - s.cy) * k
      s.r += (tr - s.r) * k; s.w += (tw - s.w) * k; s.h += (th - s.h) * k
      s.lx += (s.px - s.lx) * kl; s.ly += (s.py - s.ly) * kl
      b.style.width = s.w + 'px'; b.style.height = s.h + 'px'
      b.style.transform = `translate(${s.cx - s.w / 2}px, ${s.cy - s.h / 2}px) rotate(${s.r}deg)`
      el.style.setProperty('--x', s.lx + 'px'); el.style.setProperty('--y', s.ly + 'px')
      el.classList.toggle('locked', !!s.lock)
      if ((n++ & 3) === 0) {
        if (seen) {                                            // things may move under a still mouse (scrolling, the wheel)
          const under = document.elementFromPoint(s.px, s.py)
          s.lock = under ? under.closest('[data-target]') : null
        }
        const pad = v => String(Math.round(v)).padStart(4, '0')
        const text = s.lock ? `LOCKED · ${s.lock.dataset.target}` : `TRK ${pad(s.px)} · ${pad(s.py)}`
        if (tg.textContent !== text) tg.textContent = text
      }
      raf = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('mouseleave', leave)
    document.documentElement.addEventListener('mouseenter', enter)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf); html.classList.remove('reticle-on')
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('mouseleave', leave)
      document.documentElement.removeEventListener('mouseenter', enter)
    }
  }, [])

  // drawn straight into <body>: inside .page its position would be offset by the page's slide-in animation
  return createPortal(
    <div className="reticle" ref={root} aria-hidden="true">
      <div className="ret-h" /><div className="ret-v" />
      <div className="ret-box" ref={box}>
        <i className="ret-c tl" /><i className="ret-c tr" /><i className="ret-c bl" /><i className="ret-c br" />
        <svg className="ret-ring" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="7 9" />
          <path d="M50 2v10M50 88v10M2 50h10M88 50h10" stroke="currentColor" strokeWidth="2" />
        </svg>
        <i className="ret-dot" />
        <span className="ret-tag" ref={tag} />
      </div>
    </div>, document.body)
}
