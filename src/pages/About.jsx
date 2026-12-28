import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { profile } from '../data/profile.js'
import RetroTV from '../components/RetroTV.jsx'
import RollText from '../components/RollText.jsx'
import useScrollFx, { trackPointer } from '../hooks/useScrollFx.js'

const { about } = profile

function LocalTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id) }, [])
  return <>{now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: profile.timeZone })}</>
}

/* A paragraph whose words light up one after another while you scroll past it */
function LitText({ children }) {
  const words = children.split(' ')
  return <p className="lit" data-p style={{ '--n': words.length }}>{words.map((w, i) => <span key={i} style={{ '--i': i }}>{w} </span>)}</p>
}

/* Tools circling the UFO on two orbits. They glide to a slow drift under the mouse, and back up to speed after. */
function Orbit({ rings }) {
  const root = useRef(null), raf = useRef(0), rate = useRef(1)
  const glide = to => {
    cancelAnimationFrame(raf.current)
    const spin = [...root.current.querySelectorAll('li')].flatMap(li => li.getAnimations())
    let last = performance.now()
    const step = now => {
      rate.current += (to - rate.current) * (1 - Math.exp(-4 * (now - last) / 1000)); last = now
      const done = Math.abs(to - rate.current) < 0.005
      if (done) rate.current = to
      spin.forEach(a => { a.playbackRate = rate.current })
      if (!done) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return (
    <div className="orbit" ref={root} data-rise onPointerEnter={e => e.pointerType === 'mouse' && glide(0.12)} onPointerLeave={e => e.pointerType === 'mouse' && glide(1)}>
      <div className="orbit-core" aria-hidden="true"><i /><img src="/ufo.webp" alt="" /></div>
      {rings.map((tools, r) => (
        <ul className={'ring ring-' + r} key={r}>
          {tools.map((t, i) => <li key={t} style={{ '--at': i / tools.length }}><span>{t}</span></li>)}
        </ul>
      ))}
    </div>
  )
}

export default function About() {
  const fx = useScrollFx()
  return (
    <main className="page about-page" ref={fx}>
      <section className="ab-hero" onPointerMove={trackPointer}>
        <div className="ab-tv">
          <div className="ab-stars" aria-hidden="true"><i /><i /></div>
          <div className="ab-ship" aria-hidden="true"><div className="ab-beam" /><img src="/ufo.webp" alt="" /></div>
          <div className="ab-drop"><RetroTV src={profile.video} poster={profile.videoPoster} /></div>
        </div>
        <div className="ab-text">
          <p className="ab-note">About me</p>
          <h1>{about.title.split(' ').map((w, i) => <span className="drop" key={i}><span style={{ '--n': i }}>{w}</span></span>)}</h1>
          <p className="ab-intro">{about.intro}</p>
        </div>
      </section>

      <LitText>{about.story}</LitText>

      <section className="file" data-rise>
        <div className="file-card" onPointerMove={trackPointer}>
          <div className="file-photo"><img src={profile.portrait} alt={`Portrait, ${profile.brand}`} /><i aria-hidden="true" /></div>
          <div className="file-data">
            <h2>{profile.brand}</h2>
            <dl>
              {about.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              <div><dt>Local time</dt><dd><LocalTime /></dd></div>
            </dl>
            <div className="file-bars" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="ab-tools">
        <h2 data-rise>What keeps the ship flying</h2>
        <Orbit rings={about.tools} />
      </section>

      <div className="cta" data-rise>
        <p>Take me to your leader.</p>
        <Link className="beam-btn roll-on" to="/contact"><RollText>Or just say hello</RollText></Link>
      </div>
      <p className="hint">Keep scrolling for Contact.</p>
    </main>
  )
}
