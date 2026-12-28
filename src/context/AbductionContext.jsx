import { createContext, useContext, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import UfoOverlay from '../components/UfoOverlay.jsx'
import createUfo from '../lib/spinningUfo.js'

/*
  The UFO on the home page.
    1. when Home opens: the UFO spins in from the top-left corner, small and far away -> big and close
    2. it hovers above your photo: turning, swaying and leaning into its own movement (idle)
    3. when you scroll down: beam on, the photo is pulled up (small, smaller, smallest), the page changes to /work,
       and the UFO spins + twinkles across the Work page and drops out of the bottom of the screen
  All times are in milliseconds.
*/
const RESPECT_REDUCED_MOTION = false    // true = skip the UFO scene for people who turned animations off
const INTRO = 1600                      // 1. fly-in
const SPIN = 1.7                        // 2. spin speed while hovering (radians per second; 6.28 = one full turn)
const T = { B: 450, C: 2250, D: 2550, E: 4050, F: 4950 }   // 3. B beam on, C photo gone, D page changes, E UFO across, F UFO gone

const lerp = (a, b, t) => a + (b - a) * t
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const inOut = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)

const Ctx = createContext(null)
export const useAbduction = () => useContext(Ctx)

export function AbductionProvider({ children }) {
  const navigate = useNavigate()
  const navRef = useRef(navigate)
  navRef.current = navigate
  const ufoRef = useRef(null), imgRef = useRef(null), skinRef = useRef(null), beamRef = useRef(null)

  const engine = useMemo(() => {
    const reduce = RESPECT_REDUCED_MOTION && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const playing = { current: false }
    const s = { x: 0, y: 0, depth: 0, scale: 1, spin: 0, bank: 0, pitch: 1, twinkle: 0, visible: false }
    let ufo                                                          // the turning UFO, made the first time it is needed (null = no WebGL)
    let lastSpin = 0, lastPaint = 0, rate = SPIN
    let portraitEl = null, mode = 'none', t0 = 0, last = 0, raf = 0, pending = null, g = null, ab = null

    // where the UFO hovers: centred above the photo, its underside just over the photo's top edge
    const geom = el => {
      const vw = window.innerWidth, vh = window.innerHeight, pr = el.getBoundingClientRect()
      const W = Math.min(Math.max(vw * 0.34, 220), 420), H = W * 0.2565
      const hx = pr.left + pr.width / 2
      const hy = Math.max(H / 2 + vh * 0.03, pr.top - 8 - H / 2)
      return { vw, vh, pr, W, H, hx, hy, base: hy + 0.33 * H, ex: vw * 0.66, ey: vh * 0.48 }
    }

    const paint = gm => {
      const u = ufoRef.current, im = imgRef.current
      if (!u || !im) return
      u.style.opacity = s.visible ? '1' : '0'
      u.style.width = gm.W + 'px'
      u.style.transform = `translate(${s.x - gm.W / 2}px, ${s.y - gm.H / 2}px)`
      if (ufo === undefined) { ufo = createUfo(skinRef.current, '/ufo.webp'); im.classList.toggle('round', !!ufo) }
      const at = performance.now(), dt = (at - lastPaint) / 1000
      if (dt > 0 && dt < 0.2) rate += ((s.spin - lastSpin) / dt - rate) * 0.2
      lastSpin = s.spin; lastPaint = at
      ufo?.draw(s.spin, rate)
      const sc = s.scale * (0.12 + 0.88 * s.depth)
      const tw = s.twinkle * (0.5 + 0.5 * Math.sin(performance.now() * 0.028))
      im.style.transform = `rotate(${s.bank}rad) scale(${sc}, ${sc * s.pitch})`
      im.style.filter = `brightness(${(1 + tw * 1.1).toFixed(2)})` +
        (tw > 0.05 ? ` drop-shadow(0 0 ${Math.round(14 * tw)}px rgba(255,225,110,.9))` : '')
      u.classList.toggle('twinkle', s.twinkle > 0)
    }
    const hide = () => { s.visible = false; if (ufoRef.current) ufoRef.current.style.opacity = '0' }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    const start = () => { if (raf) return; last = performance.now(); raf = requestAnimationFrame(tick) }

    const startAbduct = now => {
      const gm = geom(portraitEl)
      const b = beamRef.current, bw = gm.pr.width * 0.8, bh = Math.max(40, gm.pr.bottom - gm.base)
      Object.assign(b.style, { left: gm.hx - bw / 2 + 'px', top: gm.base + 'px', width: bw + 'px', height: bh + 'px', display: 'block', transform: 'scaleY(0)', opacity: 0 })
      ab = { g: gm, p: portraitEl, dy: gm.base - (gm.pr.top + gm.pr.height / 2), navigated: false, to: pending }
      mode = 'abduct'; t0 = now
    }

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (mode === 'intro' || mode === 'idle') {
        if (!portraitEl) { stop(); hide(); mode = 'none'; return }
        g = geom(portraitEl)
        const t = now - t0
        if (mode === 'intro') {                                     // 1. spins in from the top-left, small -> big
          const a = inOut(Math.min(1, t / INTRO))
          s.x = lerp(-g.W * 0.6, g.hx, a); s.y = lerp(-g.H, g.hy, Math.pow(a, 1.25))
          s.depth = lerp(0.1, 1, a); s.scale = 1; s.bank = (1 - a) * 0.3; s.pitch = 1 + 0.35 * (1 - a); s.twinkle = 0
          s.spin += dt * lerp(9, SPIN, a)
          if (t >= INTRO) { mode = 'idle'; t0 = now; if (pending) startAbduct(now) }
        } else {                                                    // 2. hovers and spins like a disc
          const on = Math.min(1, t / 1800), w = t / 1000               // slow figure of eight; it leans the way it drifts and tips a little toward you
          s.x = g.hx + Math.sin(w * 0.8) * 13 * on; s.y = g.hy + Math.sin(w * 1.6 + 0.4) * 5 * on; s.depth = 1; s.scale = 1 + Math.sin(w * 0.55) * 0.014 * on
          s.bank = (Math.cos(w * 0.8) * 0.05 + Math.sin(w * 2.3) * 0.008) * on; s.pitch = 1 + Math.sin(w * 0.8 + 1) * 0.06 * on
          s.spin += dt * SPIN
        }
        paint(g)
      } else if (mode === 'abduct') {                               // 3. the abduction
        const { g: a, p, dy } = ab, t = now - t0
        if (t < T.D) {
          const k = 1 - Math.exp(-9 * dt)                              // steadies itself, then spins up while the beam is on
          s.x += (a.hx - s.x) * k; s.y += (a.hy + Math.sin(t / 260) * 2 - s.y) * k; s.scale += (1 - s.scale) * k; s.pitch += (1 - s.pitch) * k; s.bank -= s.bank * k
          s.depth = 1; s.spin += dt * lerp(SPIN, 6, seg(t, 0, T.C))
        }
        else if (t < T.E) {
          const e = inOut(seg(t, T.D, T.E))
          s.x = lerp(a.hx, a.ex, e) + Math.sin(e * Math.PI) * a.vw * 0.06; s.y = lerp(a.hy, a.ey, e)
          s.scale = lerp(1, 0.75, e); s.spin += dt * lerp(6, 9, e); s.bank = Math.sin(e * Math.PI) * 0.16; s.twinkle = 1
        } else {
          const f = Math.pow(seg(t, T.E, T.F), 2)
          s.x = lerp(a.ex, a.ex + a.vw * 0.06, f); s.y = lerp(a.ey, a.vh + a.H * 1.5, f)
          s.scale = lerp(0.75, 0.35, f); s.spin += dt * 9
        }
        const b = beamRef.current, bs = t < T.B ? seg(t, 0, T.B) : 1 - seg(t, T.C, T.D)
        b.style.transform = `scaleY(${bs})`; b.style.opacity = bs
        if (t >= T.D) b.style.display = 'none'
        if (t >= T.B && p.isConnected) {                            // the photo goes straight up: small, smaller, smallest
          const pp = seg(t, T.B, T.C), k = Math.pow(pp, 1.4)
          if (p.onAbduct) p.onAbduct(pp, a.hx, a.base)              // Home pulls its own pixels up
          else {
            p.style.translate = `0 ${dy * k}px`
            p.style.scale = Math.max(0.02, Math.pow(0.02, k))
            p.style.opacity = pp > 0.92 ? (1 - pp) / 0.08 : 1
            p.style.filter = `brightness(${1 + 1.2 * k})`
          }
        }
        if (t >= T.D && !ab.navigated) { ab.navigated = true; navRef.current(ab.to) }
        paint(a)
        if (t >= T.F) {                                             // done
          pending = null; ab = null; playing.current = false; hide(); s.twinkle = 0
          mode = 'none'
          if (portraitEl) { mode = 'intro'; t0 = now; s.visible = true }   // back on Home: fly in again
          else { stop(); return }
        }
      }
      raf = requestAnimationFrame(tick)
    }

    return {
      playing,
      // Home registers its photo here: the UFO flies in as soon as the home page is on screen
      registerPortrait(el) {
        portraitEl = el
        if (el && mode === 'none') { mode = 'intro'; t0 = performance.now(); s.visible = true; s.spin = 0; start() }
        else if (!el && (mode === 'intro' || mode === 'idle')) { mode = 'none'; stop(); hide() }
      },
      play(to) {
        if (playing.current) return
        if (!portraitEl || reduce) { navRef.current(to); return }
        if (mode === 'intro') { playing.current = true; pending = to }
        else if (mode === 'idle') { playing.current = true; pending = to; startAbduct(performance.now()) }
        else navRef.current(to)
      },
    }
  }, [])

  const value = useMemo(() => ({ play: engine.play, playing: engine.playing, registerPortrait: engine.registerPortrait }), [engine])
  return (
    <Ctx.Provider value={value}>
      {children}
      <UfoOverlay ufoRef={ufoRef} imgRef={imgRef} skinRef={skinRef} beamRef={beamRef} />
    </Ctx.Provider>
  )
}
