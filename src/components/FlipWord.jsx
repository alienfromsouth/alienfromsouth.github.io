import { useEffect, useRef } from 'react'

/* One big word. When `text` changes, the old letters roll up and away while the new ones roll in from below. */
export default function FlipWord({ text }) {
  const last = useRef(text), old = last.current
  useEffect(() => { last.current = text }, [text])
  const letters = t => [...t].map((c, i) => <span style={{ '--n': i }} key={i}>{c}</span>)
  return (
    <span className="flip">
      <span className="flip-in" key={'in-' + text}>{letters(text)}</span>
      {old !== text && <span className="flip-out" key={'out-' + old}>{letters(old)}</span>}
    </span>
  )
}
