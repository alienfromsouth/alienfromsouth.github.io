import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useAbduction } from '../context/AbductionContext.jsx'
import { profile } from '../data/profile.js'

/* Stepped white strips like the reference. `o` = how far from the right edge the strip starts. */
const ROWS = [
  { o: '24%', h: '1.1rem' }, { brand: true, o: '10%' }, { o: '34%', h: '.9rem' },
  { to: '/', label: 'Home', small: 'Start', o: '16%' }, { o: '3%', h: '.8rem' },
  { to: '/work', label: 'Work', small: 'Projects', o: '28%' }, { o: '12%', h: '.9rem' },
  { to: '/services', label: 'Services', small: 'What I do', o: '14%' }, { o: '32%', h: '.8rem' },
  { to: '/shots', label: 'Shots', small: 'My photos', o: '22%' }, { o: '5%', h: '.8rem' },
  { to: '/about', label: 'About me', small: 'Who I am', o: '8%' }, { o: '30%', h: '.8rem' },
  { to: '/contact', label: 'Contact me', small: 'Say hello', o: '20%' },
  { o: '36%', h: '1.1rem' }, { o: '6%', h: '.8rem' },
]

export default function Menu() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { play } = useAbduction()
  const vid = useRef(null)

  useEffect(() => { setOpen(false) }, [pathname])
  // the backdrop video only plays while the menu is open
  useEffect(() => { const v = vid.current; if (!v) return; if (open) v.play().catch(() => {}); else v.pause() }, [open])
  useEffect(() => {
    document.documentElement.classList.toggle('lock', open)
    const esc = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.documentElement.classList.remove('lock') }
  }, [open])

  // From the home page, "Work" triggers the UFO abduction instead of a plain page change
  const onLink = (e, to) => {
    if (to === '/work' && pathname === '/') { e.preventDefault(); setOpen(false); play('/work') }
    else if (to === pathname) { e.preventDefault(); setOpen(false) }
  }

  return (
    <>
      <button className={'menu-btn' + (open ? ' open' : '')} type="button" aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open} aria-controls="menu" onClick={() => setOpen(o => !o)}>
        <Logo className="mlogo" />
      </button>
      <div className={'scrim' + (open ? ' open' : '')} onClick={() => setOpen(false)} />
      <aside className={'menu' + (open ? ' open' : '')} id="menu" aria-label="Site menu">
        <video ref={vid} className="menu-video" src={profile.menuVideo} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
        {ROWS.map((r, i) => {
          const style = { '--o': r.o, '--i': i, ...(r.h ? { '--h': r.h } : {}) }
          if (r.brand) return <div className="strip brand" style={style} key={i}>{profile.brand}</div>
          if (r.to) return (
            <Link className="strip link" style={style} to={r.to} key={i} onClick={e => onLink(e, r.to)}>
              <i className="box" aria-hidden="true" /><i className="lock-on" aria-hidden="true" />
              <img className="box-ufo" src="/ufo.webp" alt="" aria-hidden="true" />
              <span>{r.label}</span><small>{r.small}</small>
            </Link>
          )
          return <div className="strip" style={style} key={i} aria-hidden="true" />
        })}
        <p className="strip credit" style={{ '--i': ROWS.length }}>{profile.credit}</p>
      </aside>
    </>
  )
}
