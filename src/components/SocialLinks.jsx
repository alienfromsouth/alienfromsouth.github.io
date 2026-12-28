import { profile } from '../data/profile.js'

// hand-drawn logos live in public/icons/<name>.svg (instagram, facebook, youtube, discord)
const HAS_ICON = ['instagram', 'facebook', 'youtube', 'discord']

/* Your hand-drawn logos as links. The links come from profile.socials in src/data/profile.js */
export default function SocialLinks() {
  return (
    <ul className="socials">
      {profile.socials.map(s => (
        <li key={s.name}>
          <a className="social" href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.name} (opens in a new tab)`}>
            {HAS_ICON.includes(s.icon) && <span className="social-icon" style={{ '--icon': `url(/icons/${s.icon}.svg)` }} aria-hidden="true" />}
            <span className="social-name">{s.name}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
