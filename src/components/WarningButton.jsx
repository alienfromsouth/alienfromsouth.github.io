import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/* A hazard-striped WARNING button. Clicking it plays the whole video in a hazard-striped frame over the dimmed page.
   Close it with the Close button, by clicking beside the frame, or with Esc. It also closes when the video ends. */
export default function WarningButton({ video = '/media/warning.mp4' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.classList.add('lock')                          // stops the page scrolling behind the video
    const esc = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    const v = ref.current
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}) })   // sound is allowed after a click; fall back to muted
    return () => { window.removeEventListener('keydown', esc); root.classList.remove('lock') }
  }, [open])

  return (
    <>
      <button type="button" className="warn-btn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="warn-label">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1 21h22L12 2Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M12 9v5M12 17.2v.1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          Warning
        </span>
      </button>
      {open && createPortal(
        <div className="warn-overlay" role="dialog" aria-modal="true" aria-label="Warning video" onClick={() => setOpen(false)}>
          <div className="warn-frame" onClick={e => e.stopPropagation()}>
            <video ref={ref} className="warn-video" src={video} width="702" height="396" playsInline autoPlay onEnded={() => setOpen(false)} />
            <div className="warn-bar"><b>Told you not to press it</b><button type="button" className="warn-close" autoFocus onClick={() => setOpen(false)}>Close</button></div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
