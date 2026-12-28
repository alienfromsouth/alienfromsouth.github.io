import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createGame } from './engine.js'

/* Panel that drops down over the page, with the game inside: score line, start / pause / game over screens, sound and close buttons. */
export default function GameWindow({ onClose }) {
  const dialog = useRef(null), canvas = useRef(null), game = useRef(null)
  const [s, setS] = useState({ state: 'title', score: 0, best: 0, lives: 3, wave: 1, power: '', note: '' })
  const [muted, setMuted] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const touch = window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    const d = dialog.current, root = document.documentElement
    if (!d.open) d.showModal()
    root.classList.add('lock')                                   // stops page scrolling and the UFO scene behind the game
    const g = game.current = createGame(canvas.current, { onChange: setS })
    return () => { g.destroy(); root.classList.remove('lock') }
  }, [])
  useEffect(() => { game.current?.setMuted(muted) }, [muted])

  // slide back up first, then remove the window
  const close = () => { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose(); else { game.current.pause?.(); setLeaving(true) } }
  const outside = e => {
    if (e.target !== dialog.current) return
    const r = dialog.current.getBoundingClientRect()
    if (e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right) return
    if (s.state === 'play') game.current.pause(); else close()
  }
  const act = fn => () => { fn(); dialog.current.focus() }       // give the keyboard back to the game after a button press
  const escape = e => { e.preventDefault(); if (s.state === 'play') game.current.pause(); else close() }

  return createPortal(
    <dialog className={'game' + (leaving ? ' leaving' : '')} ref={dialog} onPointerDown={outside} onAnimationEnd={e => { if (leaving && e.target === dialog.current) onClose() }} tabIndex={-1} aria-label="South Invaders, a space shooter" onCancel={escape} onClose={onClose}>
      <canvas ref={canvas} className={s.state === 'play' ? 'playing' : ''} />

      <div className="g-top">
        <p className="g-score">{String(s.score).padStart(6, '0')}<small>Best {s.best}</small></p>
        {s.state !== 'title' && <p className="g-info">Wave {s.wave}<span role="img" aria-label={`${s.lives} lives`}>{'♥'.repeat(Math.max(0, s.lives))}</span></p>}
        <div className="g-btns">
          <button type="button" onClick={act(() => setMuted(m => !m))}>{muted ? 'Sound off' : 'Sound on'}</button>
          {s.state === 'play' && <button type="button" onClick={act(() => game.current.pause())}>Pause</button>}
          <button type="button" onClick={close}>Close</button>
        </div>
      </div>

      {s.state === 'play' && s.note && <p className="g-note" key={s.note} role="status">{s.note}</p>}

      {s.state === 'title' && (
        <div className="g-panel">
          <h2>South<br />Invaders</h2>
          <p>{touch ? 'Drag to fly. The ship fires while you touch.' : 'Move with the mouse or arrow keys. Hold click or space to fire.'}</p>
          <button className="g-go" type="button" autoFocus onClick={act(() => game.current.start())}>Start</button>
        </div>
      )}
      {s.state === 'pause' && (
        <div className="g-panel">
          <h2>Paused</h2>
          <button className="g-go" type="button" autoFocus onClick={act(() => game.current.resume())}>Resume</button>
        </div>
      )}
      {s.state === 'over' && (
        <div className="g-panel" role="status">
          <h2>Game over</h2>
          <p>{s.score} points, wave {s.wave}.{s.note && ` ${s.note}!`}</p>
          <button className="g-go" type="button" onClick={act(() => game.current.start())}>Play again</button>
        </div>
      )}
    </dialog>, document.body)
}
