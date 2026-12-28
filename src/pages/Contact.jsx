import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/profile.js'
import SocialLinks from '../components/SocialLinks.jsx'
import WarningButton from '../components/WarningButton.jsx'
import RollText from '../components/RollText.jsx'
import Searchlight from '../components/Searchlight.jsx'
import useScrollFx, { trackPointer } from '../hooks/useScrollFx.js'

const { contact } = profile
const FLIGHT = 1500      // ms the message takes to reach the UFO before the email opens
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Fill in the blanks. The button beams the message up, then opens it as a ready email in the visitor's own mail app. */
function Signal() {
  const [name, setName] = useState('')
  const [need, setNeed] = useState(contact.needs[0])
  const [more, setMore] = useState('')
  const [phase, setPhase] = useState('idle')      // idle -> sending -> sent
  const [copied, setCopied] = useState(false)
  const ready = useRef(false), timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const who = name.trim()
  const body = `Hi ${profile.brand},\n\n${who ? `I'm ${who} and I` : 'I'} need ${need}.${more.trim() ? `\n\n${more.trim()}` : ''}`
  const href = `mailto:${profile.email}?subject=${encodeURIComponent(`Signal${who ? ` from ${who}` : ''}: ${need}`)}&body=${encodeURIComponent(body)}`

  const send = e => {
    if (ready.current) { ready.current = false; return }      // second, automatic click: let the link open the email
    if (phase === 'sending') return e.preventDefault()
    if (still()) return setPhase('sent')
    e.preventDefault()
    const link = e.currentTarget
    setPhase('sending')
    timer.current = setTimeout(() => { ready.current = true; link.click(); setPhase('sent') }, FLIGHT)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.email); setCopied(true) } catch { setCopied(false) }
  }

  return (
    <section className={'signal ' + phase} onPointerMove={trackPointer} aria-label="Write me a message">
      <div className="sig-sky" aria-hidden="true"><i /><img src="/ufo.webp" alt="" /></div>
      <div className="sig-text">
        <p className="sig-line">
          Hi, I'm{' '}
          <span className="blank" data-v={name || 'your name'}><input value={name} onChange={e => setName(e.target.value)} placeholder="your name" aria-label="Your name" autoComplete="name" maxLength={40} size={1} /></span>
          {' '}and I need <b className="sig-need" key={need}>{need}</b>.
        </p>
        <fieldset>
          <legend className="sr-only">What do you need?</legend>
          {contact.needs.map(n => (
            <label key={n}><input type="radio" name="need" checked={n === need} onChange={() => setNeed(n)} /><span>{n}</span></label>
          ))}
        </fieldset>
        <textarea value={more} onChange={e => setMore(e.target.value)} rows={2} placeholder="Anything else I should know?" aria-label="Anything else I should know?" maxLength={1200} />
      </div>
      <div className="sig-foot">
        <a className="beam-btn roll-on" href={href} onClick={send}><RollText>Beam it up</RollText></a>
        <p role="status">{phase === 'sent' ? 'Your email app should open with the message ready. Press send there.' : phase === 'sending' ? 'Beaming up' : 'Opens in your own email app.'}</p>
        <button type="button" className="sig-copy" onClick={copy}>{copied ? 'Copied' : 'Copy my email address'}</button>
      </div>
    </section>
  )
}

export default function Contact() {
  const fx = useScrollFx()
  return (
    <main className="page contact-page" ref={fx}>
      <Searchlight>{contact.title}</Searchlight>
      <p className="ct-lead">{contact.lead}</p>
      <div data-rise><Signal /></div>

      <section className="ct-find">
        <h2 data-rise>Find me on your planet</h2>
        <SocialLinks />
      </section>

      <section className="ct-warn" data-rise>
        <p>Whatever you do, don't press this.</p>
        <WarningButton />
      </section>

      <p className="hint">Scroll up to go back to About.</p>
      <footer>© {new Date().getFullYear()} {profile.brand}</footer>
    </main>
  )
}
