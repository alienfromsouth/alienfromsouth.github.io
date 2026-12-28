import { useEffect, useRef, useState } from 'react'

/* Where the glass sits inside public/tv/tv-frame.webp (percent of the image) and its exact outline.
   The TV picture has a see-through hole for the screen, so the video plays BEHIND it. */
const FRAME = { w: 794, h: 589, src: '/tv/tv-frame.webp' }
const SCREEN = {
  left: '8.44%', top: '9.68%', width: '66.37%', height: '71.99%',
  clipPath: 'polygon(0.00% 11.79%, 0.00% 88.44%, 1.14% 91.75%, 3.61% 94.81%, 7.02% 96.23%, 13.66% 97.64%, 25.62% 99.06%, 39.47% 99.76%, 61.48% 99.76%, 77.23% 98.58%, 90.32% 96.70%, 93.74% 95.52%, 96.58% 92.22%, 97.91% 87.50%, 99.24% 73.35%, 99.81% 60.38%, 99.81% 42.22%, 98.86% 24.53%, 97.72% 14.15%, 96.39% 9.67%, 93.74% 6.13%, 91.65% 4.72%, 85.77% 2.83%, 74.38% 1.18%, 58.63% 0.00%, 36.43% 0.24%, 18.03% 2.12%, 7.59% 4.25%, 4.55% 5.90%)',
}

/* A retro TV playing a video: static noise while it "tunes in", scanlines and a glass glare on top. */
export default function RetroTV({ src, poster }) {
  const video = useRef(null)
  const canvas = useRef(null)
  const [live, setLive] = useState(false)       // video is playing -> the static fades out
  const [done, setDone] = useState(false)       // static fully gone -> stop drawing it
  const [muted, setMuted] = useState(true)
  const [cover, setCover] = useState(false)     // fill the screen when the video is roughly screen-shaped
  const [failed, setFailed] = useState(false)    // the browser can't play this file
  const [needsTap, setNeedsTap] = useState(false)  // autoplay was blocked -> show a play button
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // static noise at low resolution, drawn until the picture arrives
  useEffect(() => {
    if (done || reduce || failed) return
    const c = canvas.current, g = c.getContext('2d')
    c.width = 120; c.height = 90
    const img = g.createImageData(120, 90)
    let raf = 0
    const draw = () => {
      const d = img.data
      for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 }
      g.putImageData(img, 0, 0)
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [done, reduce, failed])

  // start playing (muted) as soon as the TV is on the page
  useEffect(() => {
    const v = video.current
    if (!v || reduce) return
    v.muted = true
    v.play().catch(() => setNeedsTap(true))
  }, [reduce, src])

  // keep the static on screen for a moment after the video starts, like switching channels
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => setDone(true), 900)
    return () => clearTimeout(t)
  }, [live])

  // only play while the TV is on screen (several readings can arrive together: the last one is current)
  useEffect(() => {
    const v = video.current
    if (!v || reduce || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(seen => { if (seen.at(-1).isIntersecting) v.play().catch(() => {}); else v.pause() }, { threshold: 0.25 })
    io.observe(v)
    return () => io.disconnect()
  }, [reduce])

  const toggleSound = () => {
    const v = video.current
    v.muted = !v.muted
    setMuted(v.muted)
    if (!v.muted) v.play().catch(() => {})
  }

  return (
    <div className="tv-wrap">
      <figure className="tv" style={{ aspectRatio: `${FRAME.w} / ${FRAME.h}` }}>
        <div className="tv-screen" style={SCREEN}>
          <video
            ref={video} src={src} poster={poster || undefined} muted loop playsInline preload="auto"
            className={cover ? 'tv-fill' : ''} onLoadedMetadata={e => { const r = e.target.videoWidth / e.target.videoHeight; setCover(r > 0.7 && r < 1.7) }}
            autoPlay={!reduce} controls={reduce} onPlaying={() => { setLive(true); setNeedsTap(false) }} onError={() => setFailed(true)} aria-label="Video playing on a retro TV"
          />
          {!reduce && <canvas ref={canvas} className={'tv-static' + (live || failed ? ' off' : '')} aria-hidden="true" />}
          {failed && <div className="tv-msg" role="alert">This video can't play here. Use an MP4 saved as H.264 video + AAC audio, named about.mp4.</div>}
          {needsTap && !failed && <button type="button" className="tv-play" onClick={() => video.current.play()}>Press play</button>}
          <div className="tv-scan" aria-hidden="true" />
          <div className="tv-glare" aria-hidden="true" />
        </div>
        <img className="tv-frame" src={FRAME.src} width={FRAME.w} height={FRAME.h} alt="" />
      </figure>
      {!reduce && (
        <button type="button" className="tv-sound" onClick={toggleSound} aria-pressed={!muted}>
          {muted ? 'Turn the sound on' : 'Turn the sound off'}
        </button>
      )}
    </div>
  )
}
