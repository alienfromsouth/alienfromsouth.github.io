import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { projects } from '../data/projects.js'
import { profile } from '../data/profile.js'
import RollText from '../components/RollText.jsx'
import useScrollFx, { trackPointer } from '../hooks/useScrollFx.js'

export default function CaseStudy() {
  const { slug } = useParams()
  const i = projects.findIndex(p => p.slug === slug)
  return i < 0 ? <Navigate to="/work" replace /> : <Case p={projects[i]} next={projects[(i + 1) % projects.length]} />
}

function Case({ p, next }) {
  const fx = useScrollFx()
  useEffect(() => {
    document.title = `${p.title} — ${profile.brand}`
  }, [p])

  return (
    <main className="page case" ref={fx}>
      <Link className="back" to="/work"><span aria-hidden="true">←</span> All work</Link>
      <h1 className="case-title" aria-label={p.title}>
        {p.title.split(' ').map((w, k) => <span className="drop" style={{ '--n': k }} key={k} aria-hidden="true"><span>{w}</span></span>)}
      </h1>
      <p className="case-lead">{p.text}</p>
      <dl className="facts">
        <div><dt>Type</dt><dd>{p.kind}</dd></div>
        <div><dt>Year</dt><dd>{p.year}</dd></div>
        <div><dt>Built with</dt><dd>{p.tools.join(', ')}</dd></div>
      </dl>
      {p.live && <a className="beam-btn roll-on" href={p.live} target="_blank" rel="noreferrer"><RollText>Visit the live site</RollText></a>}

      <div className="cover" data-p><img src={p.shots[0]} alt={`${p.title} home page`} width="1440" height="900" /></div>

      <section className="chapter" data-rise><h2>The brief</h2><p className="big">{p.brief}</p></section>
      <section className="chapter" data-rise><h2>What I did</h2><ul className="did">{p.did.map(d => <li key={d}>{d}</li>)}</ul></section>

      <div className="shots">
        {p.shots.slice(1).map((s, k) => (
          <div className="shot" data-p key={s}>
            <div className="tilt" onPointerMove={trackPointer}><img src={s} alt={`${p.title}, screen ${k + 2}`} width="1440" height="900" loading="lazy" /></div>
          </div>
        ))}
      </div>

      <section className="chapter" data-rise><h2>The result</h2><p className="big">{p.result}</p></section>

      <Link className="next roll-on" to={`/work/${next.slug}`} onPointerMove={trackPointer} onPointerEnter={trackPointer}>
        <img src={next.shots[0]} alt="" loading="lazy" />
        <span className="next-label">Next project</span>
        <strong><RollText>{next.title}</RollText></strong>
      </Link>
    </main>
  )
}
