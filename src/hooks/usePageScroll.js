import { useEffect } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAbduction } from '../context/AbductionContext.jsx'
import { scrollGoal } from '../lib/smoothScroll.js'

/* The order of the pages when you keep scrolling. Home -> Work is the UFO scene (see Home.jsx). */
export const ORDER = ['/', '/work', '/services', '/shots', '/about', '/contact']

const PULL = 120        // how much extra scrolling at the end of a page it takes to move on (2 mouse-wheel clicks)
const SETTLE = 160      // ms after reaching the end before extra scrolling counts, so a long scroll never skips a page by accident

/* Swiping: one swipe may only turn one page. Quick swipes left over from the page before must not carry on through a short page like Shots. */
const ARRIVE = 1200     // ms a new page stays put before a swipe can turn it
const FRESH = 3000      // ms a page counts as new: until then quick follow-up swipes are ignored
const REACHED = 300     // ms the page must have rested at its end before the swipe starts
const PAUSE = 450       // ms between lifting the finger and a swipe that counts on a new page
const swipeLength = () => Math.max(110, window.innerHeight * 0.16)
let lifted = 0          // when the finger last left the screen (kept from page to page)

/*
  Scroll past the BOTTOM of a page -> next page.   Scroll past the TOP of a page -> previous page.
  Works with the mouse wheel / trackpad, swiping on a phone, and the arrow / Page / Space / Home / End keys.
*/
export default function usePageScroll() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { playing } = useAbduction()

  useEffect(() => {
    const i = ORDER.indexOf(pathname)
    if (i <= 0) return                                   // Home has its own handler (UFO abduction)
    const root = document.documentElement
    const atTop = () => window.scrollY <= 1
    const atBottom = () => window.innerHeight + window.scrollY >= root.scrollHeight - 2
    // for the wheel: it is enough that the smooth scroll is heading for the end and nearly there
    const atEdge = d => {
      const max = root.scrollHeight - window.innerHeight, near = window.innerHeight * 0.3
      return d > 0 ? scrollGoal() >= max - 2 && window.scrollY >= max - near : scrollGoal() <= 1 && window.scrollY <= near
    }
    const menuOpen = () => root.classList.contains('lock')
    const t0 = performance.now()
    const since = { 1: atBottom() ? t0 : null, '-1': atTop() ? t0 : null }   // when the page reached each end
    let busy = false, acc = 0, lastEv = 0, y0 = 0, startTop = false, startBottom = false

    const go = dir => {
      const j = i + dir
      if (busy || playing.current || menuOpen() || j < 0 || j >= ORDER.length) return
      busy = true
      const way = dir > 0 ? 'down' : 'up'
      // the new page slides over the old one (browsers without view transitions fade it in as before)
      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(ORDER[j], { state: { dir: way } })
      root.dataset.turn = way
      const turn = document.startViewTransition(() => flushSync(() => navigate(ORDER[j], { state: { dir: way, slide: true } })))
      turn.finished.finally(() => { delete root.dataset.turn })
    }
    const wheel = e => {
      const d = Math.sign(e.deltaY), now = performance.now()
      if (!d || menuOpen()) return
      if (!atEdge(d)) { since[d] = null; acc = 0; lastEv = now; return }
      if (since[d] === null) since[d] = now
      if (now - since[d] < SETTLE) { lastEv = now; return }
      if (now - lastEv > 1000 || Math.sign(acc) !== d) acc = 0
      acc += e.deltaY; lastEv = now
      if (Math.abs(acc) >= PULL) { acc = 0; go(d) }
    }
    const rested = { 1: atBottom() ? t0 : null, '-1': atTop() ? t0 : null }   // when the page came to rest at each end
    const scrolled = () => {
      const now = performance.now()
      rested[1] = atBottom() ? rested[1] ?? now : null
      rested[-1] = atTop() ? rested[-1] ?? now : null
    }
    const touchStart = e => {
      const now = performance.now(), age = now - t0
      const calm = e.touches.length === 1 && age > ARRIVE && (age > FRESH || now - lifted > PAUSE)
      const ready = d => calm && rested[d] !== null && now - rested[d] > REACHED
      scrolled()
      y0 = e.touches[0].clientY; startTop = ready(-1); startBottom = ready(1)
    }
    const touchEnd = () => { lifted = performance.now() }
    const touchMove = e => {
      const dy = y0 - e.touches[0].clientY
      if (dy > swipeLength() && startBottom && atBottom()) go(1)
      else if (dy < -swipeLength() && startTop && atTop()) go(-1)
    }
    const key = e => {
      if (e.repeat || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return
      if (e.key === ' ' && /^(BUTTON|A)$/.test(e.target.tagName)) return
      if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && atBottom()) go(1)
      else if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) && atTop()) go(-1)
    }
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('touchstart', touchStart, { passive: true })
    window.addEventListener('touchmove', touchMove, { passive: true })
    window.addEventListener('touchend', touchEnd, { passive: true }); window.addEventListener('touchcancel', touchEnd, { passive: true })
    window.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', wheel); window.removeEventListener('touchstart', touchStart)
      window.removeEventListener('touchmove', touchMove); window.removeEventListener('scroll', scrolled)
      window.removeEventListener('touchend', touchEnd); window.removeEventListener('touchcancel', touchEnd); window.removeEventListener('keydown', key)
    }
  }, [pathname, navigate, playing])
}
