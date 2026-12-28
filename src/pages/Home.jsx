import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import GameIcon from '../game/GameIcon.jsx'
import Ticker from '../components/Ticker.jsx'
import FlipWord from '../components/FlipWord.jsx'
import RollText from '../components/RollText.jsx'
import createBody from '../lib/shapeshifter.js'
import { useAbduction } from '../context/AbductionContext.jsx'
import { profile } from '../data/profile.js'

const HOLD = 5200      // ms each form stays before it changes by itself
const { forms } = profile

/* "web designer" -> ["web", "designer"]: side by side on wide screens, stacked on phones */
const split = text => { const [first, ...rest] = text.split(' '); return [first, rest.join(' ')] }

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id) }, [])
  return <p className="clock" aria-hidden="true"><b>{now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: profile.timeZone })}</b><br />{profile.city}</p>
}

export default function Home() {
  const { play, playing, registerPortrait } = useAbduction()
  const [n, setN] = useState(0)
  const [flat, setFlat] = useState(false)               // no WebGL: show the plain photo instead
  const [auto] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const canvas = useRef(null), box = useRef(null), body = useRef(null)
  const [first, second] = split(forms[n].text)
  const next = () => { if (!playing.current) setN(i => (i + 1) % forms.length) }

  useEffect(() => {
    const el = box.current
    body.current = createBody(canvas.current, el, profile.homePhoto)
    if (body.current) el.onAbduct = (p, x, y) => body.current?.suck(p, x, y)      // the UFO calls this while its beam is on
    else setFlat(true)
    registerPortrait(el)
    return () => { registerPortrait(null); el.onAbduct = null; body.current?.destroy(); body.current = null }
  }, [registerPortrait])
  useEffect(() => { body.current?.to(forms[n].shape) }, [n])
  useEffect(() => {
    if (!auto) return
    const id = setTimeout(() => { if (!playing.current) setN(i => (i + 1) % forms.length) }, HOLD)
    return () => clearTimeout(id)
  }, [n, auto, playing])

  // Scrolling / swiping / pressing Down on the home page starts the UFO abduction -> Work page
  useEffect(() => {
    const locked = () => document.documentElement.classList.contains('lock')
    const go = () => play('/work')
    let y0 = 0
    const wheel = e => {
      if (playing.current) return e.preventDefault()
      if (e.deltaY > 6 && !locked()) { e.preventDefault(); go() }
    }
    const touchStart = e => { y0 = e.touches[0].clientY }
    const touchMove = e => {
      if (playing.current) return e.preventDefault()
      if (y0 - e.touches[0].clientY > 40 && !locked()) { e.preventDefault(); go() }
    }
    const key = e => {
      const down = ['ArrowDown', 'PageDown', ' '].includes(e.key)
      if (playing.current && (down || ['ArrowUp', 'PageUp', 'Home', 'End'].includes(e.key))) return e.preventDefault()
      if (down && !locked() && !/^(INPUT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName)) { e.preventDefault(); go() }
    }
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('touchstart', touchStart, { passive: true })
    window.addEventListener('touchmove', touchMove, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', wheel); window.removeEventListener('touchstart', touchStart)
      window.removeEventListener('touchmove', touchMove); window.removeEventListener('keydown', key)
    }
  }, [play, playing])

  return (
    <main className="shift">
      <h1 className="sr-only">{profile.brand}. {forms.slice(1).map(f => f.text).join(', ')} in {profile.city}.</h1>
      <canvas className="body" ref={canvas} onClick={next} aria-hidden="true" />
      <div className="body-box" ref={box}>{flat && <img src={profile.homePhoto} alt={`Portrait, ${profile.brand}`} />}</div>
      <Clock />
      <div className="pitch"><p>{profile.pitch}</p><Link to="/contact">Start a project</Link></div>

      <div className="iam" aria-hidden="true">
        <span className="iam-note">Right now I'm a</span>
        <p><FlipWord text={first} /><FlipWord text={second} /></p>
      </div>

      <div className="home-foot">
        <button className="beam-btn roll-on" type="button" onClick={() => play('/work')}><RollText>Scroll to get abducted</RollText></button>
        <div className="picker" role="group" aria-label="Change my shape">
          <span aria-hidden="true">Change my shape</span>
          <div>
            {forms.map((f, i) => (
              <button type="button" key={f.shape} className={i === n ? 'on' : ''} aria-pressed={i === n} aria-label={f.text} onClick={() => { if (!playing.current) setN(i) }}>
                <i style={{ '--hold': HOLD + 'ms' }} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <GameIcon />
      <Ticker />
    </main>
  )
}
