import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Searchlight from '../components/Searchlight.jsx'
import RollText from '../components/RollText.jsx'
import GameIcon from '../game/GameIcon.jsx'
import { profile } from '../data/profile.js'

/* Shown for addresses that do not exist */
export default function Lost() {
  useEffect(() => { document.title = `Page not found — ${profile.brand}` }, [])
  return (
    <main className="page contact-page lost">
      <Searchlight>Lost in space.</Searchlight>
      <p className="ct-lead">There is no page at this address. It may have been abducted.</p>
      <Link className="beam-btn roll-on" to="/"><RollText>Take me home</RollText></Link>
      <GameIcon />
    </main>
  )
}
