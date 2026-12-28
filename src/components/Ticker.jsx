import Logo from './Logo.jsx'
import { profile } from '../data/profile.js'

function Compass() {
  return (
    <svg className="ico compass" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 6v14m-5-5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="16" y="29" fontSize="8" fontWeight="700" textAnchor="middle" fill="currentColor" fontFamily="Arial,sans-serif">S</text>
    </svg>
  )
}

/* Footer strip that scrolls right to left forever. Two identical halves = no gap, no jump. */
export default function Ticker() {
  const group = (hidden) => (
    <div className="group" aria-hidden={hidden || undefined}>
      {Array.from({ length: 12 }, (_, i) => (
        <span className="item" key={i}>
          <Logo className="ico logo" />
          <b>{profile.brand}</b>
          <Compass />
        </span>
      ))}
    </div>
  )
  return (
    <div className="ticker" role="marquee" aria-label={profile.brand}>
      <div className="track">{group(false)}{group(true)}</div>
    </div>
  )
}
