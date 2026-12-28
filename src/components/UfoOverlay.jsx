/* Full-screen layer for the UFO + its light beam. It never blocks clicks.
   AbductionContext moves these elements every frame. */
export default function UfoOverlay({ ufoRef, imgRef, skinRef, beamRef }) {
  return (
    <>
      <div className="ufo-beam" ref={beamRef} aria-hidden="true" />
      <div className="ufo" ref={ufoRef} aria-hidden="true">
        {/* the canvas draws the turning UFO over the plain picture, which stays as a fallback */}
        <div className="ufo-body" ref={imgRef}><img src="/ufo.webp" alt="" width="573" height="147" draggable="false" /><canvas ref={skinRef} /></div>
        <i className="sp s1" /><i className="sp s2" /><i className="sp s3" /><i className="sp s4" /><i className="sp s5" />
      </div>
    </>
  )
}
