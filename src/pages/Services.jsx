import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { services, steps } from '../data/services.js'
import RollText from '../components/RollText.jsx'
import ServiceIcon from '../components/ServiceIcon.jsx'
import SpinUfo from '../components/SpinUfo.jsx'
import createBody from '../lib/shapeshifter.js'
import { glideTo } from '../lib/smoothScroll.js'
import useScrollFx from '../hooks/useScrollFx.js'

const TITLE = 'What I can beam down'

/*
  The UFO stays on screen while you scroll. Under its beam, a cloud of pixels rebuilds itself into
  whatever you are reading about: planet (intro), then the form of each service (`icon` in services.js).
*/
export default function Services() {
  const fx = useScrollFx()
  const [n, setN] = useState(0)                 // 0 = intro, 1.. = services
  const [flat, setFlat] = useState(false)       // no WebGL: show line drawings instead
  const canvas = useRef(null), box = useRef(null), body = useRef(null), list = useRef(null)

  useEffect(() => {
    body.current = createBody(canvas.current, box.current, null, { fade: 1.3, morph: 1200 })
    if (!body.current) setFlat(true)
    return () => { body.current?.destroy(); body.current = null }
  }, [])
  useEffect(() => { body.current?.to(n ? services[n - 1].icon : 'planet') }, [n])

  // whichever block crosses the middle of the screen is the one being beamed
  useEffect(() => {
    const blocks = [...list.current.children]
    const io = new IntersectionObserver(seen => seen.forEach(e => { if (e.isIntersecting) setN(blocks.indexOf(e.target)) }), { rootMargin: '-50% 0px -50% 0px' })
    blocks.forEach(b => io.observe(b))
    return () => io.disconnect()
  }, [])

  return (
    <main className="page services-page" ref={fx}>
      <div className="cargo">
        <div className="cargo-stage" aria-hidden="true">
          <canvas ref={canvas} />
          <div className="cargo-ship">
            <SpinUfo />
            <i className="cargo-beam" key={n} />
          </div>
          <div className="cargo-box" ref={box}>{flat && n > 0 && <ServiceIcon name={services[n - 1].icon} />}</div>
        </div>

        <div className="cargo-list" ref={list}>
          <header className={n === 0 ? 'on' : ''}>
            <h1><span className="sr-only">{TITLE}</span><span aria-hidden="true">{TITLE.split(' ').map((w, i) => <span className="drop" key={i}><span style={{ '--n': i }}>{w}</span></span>)}</span></h1>
            <ul>{services.map((s, i) => <li key={s.title}><button type="button" onClick={() => glideTo(list.current.children[i + 1])}>{s.title}</button></li>)}</ul>
          </header>
          {services.map((s, i) => (
            <section className={n === i + 1 ? 'on' : ''} key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
              <ul>{s.gets.map(g => <li key={g}>{g}</li>)}</ul>
            </section>
          ))}
        </div>
      </div>

      <div className="svc-rest">
        <h2 className="flight-title" data-rise>How a project runs</h2>
        <div className="flight" data-p>
          <div className="flight-line" aria-hidden="true"><SpinUfo /></div>
          <ol style={{ '--count': steps.length }}>{steps.map((s, i) => <li key={s.title} style={{ '--n': i }}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
        </div>

        <div className="cta" data-rise>
          <p>Got something in mind?</p>
          <Link className="beam-btn roll-on" to="/contact"><RollText>Start a project</RollText></Link>
        </div>
        <p className="hint">Keep scrolling for Shots.</p>
      </div>
    </main>
  )
}
