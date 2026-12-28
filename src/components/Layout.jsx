import { useEffect, useLayoutEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Menu from './Menu.jsx'
import PageNav from './PageNav.jsx'
import SmoothCursor from './SmoothCursor.jsx'
import usePageScroll from '../hooks/usePageScroll.js'
import { startSmoothScroll, jumpTo } from '../lib/smoothScroll.js'
import { prepare } from '../lib/shapeshifter.js'
import { loadUfo } from '../lib/spinningUfo.js'
import { profile } from '../data/profile.js'

const TITLES = { '/work': 'Work', '/services': 'Services', '/shots': 'Shots', '/about': 'About', '/contact': 'Contact' }

export default function Layout() {
  const { pathname, state } = useLocation()
  const dir = state?.dir || 'down'            // 'up' when you arrived by scrolling up
  usePageScroll()
  useEffect(() => { startSmoothScroll() }, [])
  // browser tab title; case studies and the lost page set their own
  useEffect(() => {
    if (pathname === '/') document.title = `${profile.brand} — Websites, online stores and web apps`
    else if (TITLES[pathname]) document.title = `${TITLES[pathname]} — ${profile.brand}`
  }, [pathname])
  // get the heavy parts of Services ready while nothing else is going on, so the page opens without a pause
  useEffect(() => {
    const idle = window.requestIdleCallback || (f => setTimeout(f, 300))
    const id = setTimeout(() => { idle(() => prepare('planet')); idle(() => { loadUfo('/ufo.webp').catch(() => {}) }) }, 1200)
    return () => clearTimeout(id)
  }, [])

  // new page starts at its top (or at its bottom if you arrived by scrolling up)
  useLayoutEffect(() => {
    jumpTo(dir === 'up' ? document.documentElement.scrollHeight : 0)
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {pathname !== '/' && <Link className="brand-link" to="/">{profile.brand}</Link>}
      <PageNav />
      <Menu />
      <SmoothCursor />
      <div key={pathname} className={`view ${dir}${state?.slide ? ' slid' : ''}`}>
        <Outlet />
      </div>
    </>
  )
}
