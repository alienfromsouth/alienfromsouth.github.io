import { useEffect, useRef } from 'react'

const LOOP = 3300      // ms for one full roll
const BAND = 1.32      // visible height, in rows
const BEND = 0.52      // how far the right side runs ahead of the left (1 = a full roll)

/*
  A wordmark that rolls downward forever, solid row then outlined row, bent into a wave.
  Both rows are drawn once to a hidden canvas; every frame copies it column by column, each column shifted a little more.
*/
export default function WaveWord({ text }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'), tile = document.createElement('canvas'), tx = tile.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dark = window.matchMedia('(prefers-color-scheme: dark)')
    const touch = window.matchMedia('(pointer: coarse)').matches
    let W = 0, H = 0, raf = 0, visible = true, dead = false

    const build = () => {
      const dpr = Math.min(touch ? 1.5 : 2, window.devicePixelRatio || 1), css = cv.clientWidth
      if (!css || dead) return
      W = Math.round(css * dpr)
      const font = px => `800 ${px}px "Instrument Sans", "Helvetica Neue", Arial, sans-serif`
      tx.font = font(100)
      const size = 100 * (W - 6 * dpr) / tx.measureText(text).width
      const tall = css < 600 ? 2.3 : 1.45                      // letters are stretched upward, more on phones
      const cap = size * 0.7 * tall
      H = Math.round(cap * 1.12)
      tile.width = W; tile.height = H * 2
      cv.width = W; cv.height = Math.round(H * BAND)
      tx.fillStyle = tx.strokeStyle = getComputedStyle(cv).color
      for (const row of [0, 1]) {
        tx.save(); tx.translate(3 * dpr, H * row + H - (H - cap) / 2); tx.scale(1, tall); tx.font = font(size)
        if (row === 0) tx.fillText(text, 0, 0)
        else {                                                 // outline: thick stroke, then cut the letter shapes out of it
          tx.lineWidth = 2.2 * dpr; tx.lineJoin = 'round'; tx.strokeText(text, 0, 0)
          tx.globalCompositeOperation = 'destination-out'; tx.fillText(text, 0, 0)
        }
        tx.restore()
      }
      draw(performance.now())
    }
    const draw = now => {
      const step = touch ? 3 : 2, L = H * 2, t = still ? 0.06 : now / LOOP
      ctx.clearRect(0, 0, W, cv.height)
      for (let x = 0; x < W; x += step) {
        const u = x / W, s = u * u * (3 - 2 * u)                // smooth S from left to right
        const y = (((t - BEND * s) % 1) + 1) % 1 * L
        if (y < cv.height) ctx.drawImage(tile, x, 0, step, L, x, y, step, L)          // only the copies that can be seen
        if (y > 0) ctx.drawImage(tile, x, 0, step, L, x, y - L, step, L)
      }
    }
    const loop = now => { raf = 0; if (H) draw(now); run() }
    const run = () => { if (!raf && visible && !still && !dead) raf = requestAnimationFrame(loop) }

    const ro = new ResizeObserver(build); ro.observe(cv)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run() }); io.observe(cv)
    dark.addEventListener('change', build)
    document.fonts.load('800 100px "Instrument Sans"').then(build)
    run()
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); dark.removeEventListener('change', build) }
  }, [text])
  return <canvas className="wave" ref={ref} aria-hidden="true" />
}
