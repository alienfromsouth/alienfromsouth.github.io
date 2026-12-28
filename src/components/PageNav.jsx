import { Link, useLocation } from 'react-router-dom'
import { useAbduction } from '../context/AbductionContext.jsx'

const LINKS = [
  { to: '/work', label: 'Work' },
  { to: '/services', label: 'Services' },
  { to: '/shots', label: 'Shots' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

/* Always-visible page links (on Home, Work starts the UFO scene), so nobody has to discover scroll-to-navigate. */
export default function PageNav() {
  const { pathname } = useLocation()
  const { play } = useAbduction()
  return (
    <nav className="page-nav" aria-label="Pages">
      {LINKS.map(l => {
        const exact = l.to === pathname, active = exact || pathname.startsWith(l.to + '/')
        return (
          <Link key={l.to} to={l.to} aria-current={exact ? 'page' : undefined} className={active ? 'active' : undefined}
            onClick={e => { if (exact) e.preventDefault(); else if (pathname === '/' && l.to === '/work') { e.preventDefault(); play('/work') } }}>
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
