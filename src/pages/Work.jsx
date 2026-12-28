import { useRef } from 'react'
import { profile } from '../data/profile.js'
import ProjectWheel from '../components/ProjectWheel.jsx'
import TargetReticle from '../components/TargetReticle.jsx'
import WaveWord from '../components/WaveWord.jsx'

export default function Work() {
  const track = useRef(null)
  return (
    <main className="work" ref={track}>
      <TargetReticle />
      <div className="work-stage">
        <header className="poster">
          <div className="poster-block" aria-hidden="true" />
          <h1><span>Welcome to</span> <span className="sr-only">{profile.brand}, selected work</span></h1>
          <p className="end">{profile.city}</p>
          <WaveWord text={profile.brand} />
          <p>Selected work</p>
          <p className="end">Scroll or drag</p>
        </header>
        <ProjectWheel track={track} />
      </div>
    </main>
  )
}
