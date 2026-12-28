/*
  The "camera" of the Shots page. It zooms in and brings the previewed photo near the middle of the screen, slides to the
  next one as the mouse moves along the row, and zooms out again when the mouse leaves.
  Which photo is previewed depends on where the photos stand WITHOUT zoom, so the moving picture can never cause flicker.
*/
const ZOOM = 1.55, ZOOM_AUTO = 1.22       // mouse, tap or keyboard / changing by itself
const SPEED = 5                           // higher = quicker, lower = softer
const CENTRE = 0.85                       // 1 = exactly in the middle of the screen, 0 = stays where it was
const DRIFT = 50                          // px the row leans away from the mouse
const EDGE = 36                           // px around the row that still counts as "on it"

/* stage: the untransformed wrapper. grid: the element that gets zoomed. shots: one button per frame. onHover(i): -1 = none. */
export function createCamera(stage, grid, shots, { onHover, onPoint }) {
  const spring = v => ({ v, s: 0 })
  const z = spring(1), x = spring(0), y = spring(0)
  let mouse = null, hover = -1, pick = -1, auto = -1, aimed = null, raf = 0, last = performance.now(), drawn = '', layer = false

  // spring without overshoot: eases in as well as out, and changes direction softly
  const step = (p, to, dt) => { p.s += (SPEED * SPEED * (to - p.v) - 2 * SPEED * p.s) * dt; p.v += p.s * dt }
  const box = i => ({ x: shots[i].offsetLeft, y: shots[i].offsetTop, w: shots[i].offsetWidth, h: shots[i].offsetHeight })

  /* where the camera has to be for photo i (worked out once per photo, so the page can still scroll) */
  const aimAt = (i, most, r) => {
    const b = box(i), vw = document.documentElement.clientWidth, vh = window.innerHeight
    const k = Math.max(1, Math.min(most, (vh - 170) / b.h, vw * 0.86 / b.w))
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2
    const sx = cx + (vw / 2 - r.left - cx) * CENTRE, sy = cy + (vh / 2 + 24 - r.top - cy) * CENTRE
    return { i, most, k, x: sx - cx * k, y: sy - cy * k, top: sy - b.h * k / 2, bottom: sy + b.h * k / 2 }
  }

  const underMouse = r => {
    const mx = mouse.x - r.left, my = mouse.y - r.top
    if (hover === -1) return shots.findIndex((_, i) => { const b = box(i); return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h })
    // already previewing: gaps count for the nearest photo, and the zoomed photo's full height counts as well
    if (my < Math.min(0, aimed?.top ?? 0) - EDGE || my > Math.max(r.height, aimed?.bottom ?? 0) + EDGE) return -1
    let best = -1, near = Infinity
    shots.forEach((_, i) => { const b = box(i), d = Math.hypot((mx - b.x - b.w / 2) / b.w, (my - b.y - b.h / 2) / b.h); if (d < near) { near = d; best = i } })
    return best
  }

  const frame = now => {
    raf = requestAnimationFrame(frame)
    let left = Math.min(0.05, Math.max(0, now - last) / 1000); last = now
    const r = stage.getBoundingClientRect(), over = mouse ? underMouse(r) : -1
    if (over !== hover) { hover = over; onHover(over) }

    const i = hover >= 0 ? hover : pick >= 0 ? pick : auto, most = hover >= 0 || pick >= 0 ? ZOOM : ZOOM_AUTO
    if (i < 0) aimed = null
    else if (!aimed || aimed.i !== i || aimed.most !== most) aimed = aimAt(i, most, r)
    let lean = 0
    if (hover >= 0) {
      const nx = mouse.x / window.innerWidth * 2 - 1, ny = mouse.y / window.innerHeight * 2 - 1
      lean = -nx * DRIFT; onPoint(hover, nx * 0.7, ny * 0.7)
    }
    while (left > 0) {                                                       // small fixed steps: same feel at any frame rate
      const dt = Math.min(left, 1 / 240); left -= dt
      step(z, aimed ? aimed.k : 1, dt); step(x, aimed ? aimed.x + lean : 0, dt); step(y, aimed ? aimed.y : 0, dt)
    }
    const rest = !aimed && Math.abs(z.v - 1) < 0.0004 && Math.abs(x.v) + Math.abs(y.v) < 0.1
    const css = rest ? 'none' : `translate3d(${x.v.toFixed(3)}px, ${y.v.toFixed(3)}px, 0) scale(${z.v.toFixed(5)})`
    // while moving, the row is one ready-made layer (smooth); once at rest it is redrawn sharp
    const moving = !rest && (Math.abs(z.s) > 0.004 || Math.abs(x.s) + Math.abs(y.s) > 2)
    if (moving !== layer) { layer = moving; grid.style.willChange = moving ? 'transform' : '' }
    if (css !== drawn) grid.style.transform = drawn = css
  }

  const page = stage.closest('main')
  const move = e => { if (e.pointerType === 'mouse') mouse = page.contains(e.target) ? { x: e.clientX, y: e.clientY } : null }
  const out = () => { mouse = null }, resize = () => { aimed = null }
  window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('resize', resize)
  document.documentElement.addEventListener('mouseleave', out)
  raf = requestAnimationFrame(frame)
  return {
    aim(picked, byItself) { pick = picked; auto = byItself },
    destroy() {
      cancelAnimationFrame(raf); grid.style.transform = grid.style.willChange = ''
      window.removeEventListener('pointermove', move); window.removeEventListener('resize', resize)
      document.documentElement.removeEventListener('mouseleave', out)
    },
  }
}
