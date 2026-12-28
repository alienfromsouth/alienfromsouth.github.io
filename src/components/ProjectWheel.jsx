import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { projects } from '../data/projects.js'
import { profile } from '../data/profile.js'

const CARDS = [
  ...projects.map(p => ({ key: p.slug, to: `/work/${p.slug}`, title: p.title, kind: p.kind, img: p.shots[0].replace('/work/', '/work/card/'), color: p.color, ink: p.ink })),
  { key: 'me', to: '/about', title: 'Me', kind: 'About', img: profile.portrait, me: true },
]
const N = CARDS.length
const COPIES = Math.max(1, Math.round(12 / N))        // repeat the set so the wheel is full (about 12 cards)
const STEP = 360 / (N * COPIES)
const REST = 3000                                     // ms on each card before the wheel moves on by itself
const SETTLE = 140                                    // ms without scrolling before it glides onto a card
const NEAR = 0.3                                      // share of the zoom a passing card gets while you are still scrolling
const mod = (a, b) => ((a % b) + b) % b

/*
  The wheel follows the scroll position exactly, then glides onto the nearest card once scrolling stops.
  Cards around a hub. The wheel turns when the page scrolls, when you drag it, and by itself while nobody is pointing at it.
  `track` is the tall element whose scroll position drives it.
*/
export default function ProjectWheel({ track }) {
  const wheel = useRef(null)
  const s = useRef({ scroll: 0, extra: 0, drag: 0, angle: 0, hover: false, focus: false, down: null, moved: false, last: 0, zoom: 0 }).current
  const [active, setActive] = useState(0)

  const sync = () => setActive(mod(Math.round(s.scroll + s.extra - s.drag / STEP), N))

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = window.matchMedia('(pointer: coarse)').matches
    const cards = [...wheel.current.querySelectorAll('.w-card')].map(el => ({ el, face: el.querySelector('.w-face'), dim: el.querySelector('.w-dim') }))
    // styles are only written when they really change: this keeps the wheel light on phones
    const put = (c, key, v, write) => { if (c[key] !== v) { c[key] = v; write(v) } }
    const turn = {}
    let top = 0, room = 1, reach = 180                                     // reach: cards further round than this are off the screen
    const measure = () => {
      const el = track.current
      if (!el) return
      top = el.getBoundingClientRect().top + window.scrollY; room = Math.max(1, el.offsetHeight - window.innerHeight)
      const h = cards[0].el.offsetHeight, r = -cards[0].el.offsetTop - h / 2, out = (window.innerWidth / 2 + h * 0.75) / r
      reach = touch && out < 1 ? Math.asin(out) * 180 / Math.PI : touch ? 100 : 180   // with a mouse or keyboard every card stays reachable
    }
    measure()
    let raf = 0, prev = performance.now()
    const loop = now => {
      if (!wheel.current) return                                           // page is closing
      const dt = Math.min(0.05, Math.max(0, now - prev) / 1000); prev = now
      const scrolling = now - s.last < SETTLE
      if (!scrolling && !s.down) {                                         // stopped between two cards: aim for the nearest
        const total = s.scroll + s.extra
        s.extra += Math.round(total) - total
      }
      const target = -(s.scroll + s.extra) * STEP + s.drag
      const speed = s.down ? 24 : scrolling ? 14 : 4.5                     // higher = follows more tightly
      s.angle += (target - s.angle) * (still ? 1 : 1 - Math.exp(-speed * dt))
      put(turn, 'at', s.angle.toFixed(3), v => { wheel.current.style.transform = `rotate(${v}deg)` })
      const settled = !scrolling && !s.down && Math.abs(target - s.angle) < STEP * 0.4
      s.zoom += ((settled ? 1 : NEAR) - s.zoom) * (still ? 1 : 1 - Math.exp(-(settled ? 4.2 : 7) * dt))   // grows gently once a card is picked, eases back when you move on
      cards.forEach((c, i) => {
        const a = mod(i * STEP + s.angle + 180, 360) - 180
        const seen = Math.abs(a) <= reach
        put(c, 'seen', seen, v => { c.el.style.visibility = v ? '' : 'hidden' })
        if (!seen) return
        if (!touch) put(c, 'angle', a.toFixed(2), v => { c.el.dataset.angle = v })   // read by the target lock
        const t = Math.max(0, 1 - Math.abs(a) / STEP)
        put(c, 'z', (1 + t * t * (3 - 2 * t) * s.zoom * 0.15).toFixed(4), v => { c.face.style.scale = v })
        put(c, 'dark', ((1 - t) * Math.max(0, s.zoom - NEAR) / (1 - NEAR) * 0.38).toFixed(3), v => { c.dim.style.opacity = v })
        put(c, 'front', Math.abs(a) < STEP / 2 ? 3 : 1, v => { c.el.style.zIndex = v })   // the top card sits in front
      })
      raf = requestAnimationFrame(loop)
    }
    const onScroll = () => {
      const n = Math.min(1, Math.max(0, (window.scrollY - top) / room)) * (N - 1)
      if (n !== s.scroll) {
        if (s.focus) s.extra -= n - s.scroll                               // keep the keyboard-focused card on top
        s.scroll = n; s.last = performance.now(); sync()
      }
    }
    onScroll()
    s.angle = -(s.scroll + s.extra) * STEP + (still ? 0 : 70)            // spins into place when the page opens
    raf = requestAnimationFrame(loop)
    const onResize = () => { measure(); onScroll() }
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onResize)
    const id = still ? 0 : setInterval(() => { if (!s.hover && !s.focus && !s.down && !document.hidden) { s.extra++; sync() } }, REST)
    return () => { cancelAnimationFrame(raf); clearInterval(id); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // drag / swipe sideways
  const down = e => { if (e.button) return; s.down = { x: e.clientX, id: e.pointerId }; s.moved = false }
  const move = e => {
    if (!s.down) return
    const dx = e.clientX - s.down.x
    if (!s.moved && Math.abs(dx) > 8) { s.moved = true; e.currentTarget.setPointerCapture(s.down.id) }
    if (s.moved) { s.drag = dx * 0.16; sync() }
  }
  const up = () => { if (!s.down) return; s.extra -= s.drag / STEP; s.drag = 0; s.down = null; sync() }
  const click = e => { if (s.moved) { e.preventDefault(); e.stopPropagation(); s.moved = false } }
  const focusCard = (e, i) => {
    if (!e.currentTarget.matches(':focus-visible')) return
    s.focus = true
    const all = N * COPIES
    s.extra += mod(i - (s.scroll + s.extra) + all / 2, all) - all / 2; sync()   // bring it to the top the short way round
  }

  const cur = CARDS[active]
  // the cards never change, so a new label in the hub does not have to redo them
  const cards = useMemo(() => Array.from({ length: N * COPIES }, (_, i) => {
    const c = CARDS[i % N], copy = i >= N
    return (
      <Link className={'w-card' + (c.me ? ' me' : '')} to={c.to} key={i} data-target={c.title.toUpperCase()}
        style={{ '--a': i * STEP + 'deg', '--card': c.color, '--card-ink': c.ink }}
        aria-hidden={copy || undefined} tabIndex={copy ? -1 : undefined}
        onPointerEnter={e => { if (e.pointerType === 'mouse') s.hover = true }} onPointerLeave={() => { s.hover = false }}
        onFocus={e => focusCard(e, i)} onBlur={() => { s.focus = false }}>
        <span className="w-face">
          <span className="w-title">{c.title}</span>
          <img src={c.img} alt="" draggable="false" decoding="async" />
          <i className="w-dim" />
        </span>
      </Link>
    )
  }), []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="wheel-area" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={click} onDragStart={e => e.preventDefault()}>
      <div className="wheel" ref={wheel}>
        {cards}
      </div>
      <div className="hub" aria-hidden="true">
        <svg className="hub-ring" viewBox="0 0 200 200">
          <defs><path id="hub-path" d="M100 26a74 74 0 1 1-.01 0" /></defs>
          <text textLength="458"><textPath href="#hub-path">{`${profile.brand} · `.repeat(4)}</textPath></text>
        </svg>
        <div className="hub-label" key={cur.key}><i>▲</i><b>{cur.title}</b><span>{cur.kind}</span></div>
      </div>
    </div>
  )
}
