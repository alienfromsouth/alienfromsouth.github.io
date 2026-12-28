import { useEffect, useRef, useState } from 'react'
import { frames } from '../data/shots.js'
import { createDissolve } from '../lib/pixelDissolve.js'
import { createCamera } from '../lib/shotsCamera.js'

const HOLD = 2600, REST = 1500           // ms: how long a frame shows its second photo by itself, and the gap before the next one
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/*
  Four frames, two photos each. Hover, tap or focus dissolves a frame into its second photo while the camera brings it
  to the middle and the others go out of focus; left alone, the frames take turns.
*/
export default function Shots() {
  const stage = useRef(null), grid = useRef(null), els = useRef([]), fx = useRef(null), cam = useRef(null)
  const touched = useRef(false)
  const [gl, setGl] = useState(false)    // true once the pixel effect is drawing (until then plain <img>s show)
  const [hover, setHover] = useState(-1) // frame under the mouse (-1: none)
  const [pick, setPick] = useState(-1)   // frame chosen by tap or keyboard
  const [auto, setAuto] = useState(-1)   // frame that is changing by itself
  const held = hover !== -1 ? hover : pick
  const on = i => (held === -1 ? auto === i : held === i)
  const busy = held !== -1 || auto !== -1   // one photo is being previewed, the others go out of focus

  useEffect(() => {
    if (calm()) return
    setGl(true)
    const shots = [...grid.current.querySelectorAll('.shot')]
    fx.current = createDissolve(grid.current, [...els.current], frames, ok => { if (!ok) setGl(false) })
    if (!fx.current) setGl(false)
    cam.current = createCamera(stage.current, grid.current, shots, { onHover: setHover, onPoint: (i, x, y) => fx.current?.point(i, x, y) })
    return () => { fx.current?.destroy(); cam.current.destroy(); fx.current = cam.current = null }
  }, [])

  useEffect(() => {
    frames.forEach((_, i) => fx.current?.show(i, on(i), busy && !on(i)))
    cam.current?.aim(pick, held === -1 ? auto : -1)
  }, [held, pick, auto]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (held !== -1 || calm()) { setAuto(-1); return }
    let i = 0, timer = 0
    const next = () => {
      if (document.hidden) { timer = setTimeout(next, REST); return }
      setAuto(i); i = (i + 1) % frames.length
      timer = setTimeout(() => { setAuto(-1); timer = setTimeout(next, REST) }, HOLD)
    }
    timer = setTimeout(next, 3500)
    return () => clearTimeout(timer)
  }, [held])

  const toggle = i => setPick(p => (p === i ? -1 : i))

  return (
    <main className="page shots" onClick={e => { if (!e.target.closest('.shot')) setPick(-1) }}>
      <h1>Shots</h1>
      <div className="shots-stage" ref={stage}>
        <div className={'shots-grid' + (gl ? ' gl' : '') + (busy ? ' busy' : '')} ref={grid}>
          {frames.map((pair, i) => (
            <button className={'shot' + (on(i) ? ' on' : '')} type="button" key={pair[0].src} aria-pressed={on(i)}
              onPointerDown={e => { touched.current = e.pointerType !== 'mouse' }}
              onFocus={e => e.currentTarget.matches(':focus-visible') && setPick(i)} onBlur={() => setPick(p => (p === i ? -1 : p))}
              onClick={e => { if (e.detail === 0 || touched.current || calm()) toggle(i) }}>
              <span className="shot-frame" ref={el => { els.current[i] = el }}>
                {pair.map((s, k) => <img key={s.src} src={s.src} alt={s.alt} draggable="false" aria-hidden={on(i) !== (k === 1)} style={{ objectPosition: s.focus.map(v => v * 100 + '%').join(' ') }} />)}
              </span>
              <span className="shot-words">{pair.map((s, k) => <span key={s.word} aria-hidden={on(i) !== (k === 1)}>{s.word}</span>)}</span>
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}
