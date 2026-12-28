import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { sprites } from './sprites.js'

const GameWindow = lazy(() => import('./GameWindow.jsx'))        // the game itself is only downloaded when someone opens it

export default function GameIcon() {
  const [open, setOpen] = useState(false)
  const alien = useRef(null), ship = useRef(null), btn = useRef(null)
  useEffect(() => {
    const S = sprites()
    for (const [ref, img] of [[alien, S.green], [ship, S.ship]]) { const c = ref.current; c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0) }
  }, [])
  const opened = useRef(false)
  useEffect(() => {                                              // after the window is gone, put keyboard focus back on the icon
    if (open) opened.current = true
    else if (opened.current) btn.current?.focus()
  }, [open])
  return (
    <>
      <button className="game-icon" type="button" ref={btn} onClick={() => setOpen(true)} aria-label="Play South Invaders">
        <span className="gi-tile" aria-hidden="true"><canvas className="gi-alien" ref={alien} /><i /><canvas className="gi-ship" ref={ship} /></span>
        <span className="gi-label" aria-hidden="true">Play</span>
      </button>
      {open && <Suspense fallback={null}><GameWindow onClose={() => setOpen(false)} /></Suspense>}
    </>
  )
}
