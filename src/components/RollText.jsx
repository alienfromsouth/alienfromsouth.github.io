/* Text whose letters roll upward one by one when the nearest parent with class "roll-on" is hovered or focused. */
export default function RollText({ children }) {
  let n = 0
  return (
    <span className="roll">
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(' ').map((word, w) => (
          <span className="roll-word" key={w}>
            {[...word].map((c, i) => <span className="roll-c" data-c={c} style={{ '--n': n++ }} key={i}>{c}</span>)}
          </span>
        ))}
      </span>
    </span>
  )
}
