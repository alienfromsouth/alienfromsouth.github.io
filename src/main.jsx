import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles/index.css'

// some hosts add a slash to the address (/work/): take it off, the pages are listed without it
const { pathname, search, hash } = window.location
if (/.\/$/.test(pathname)) window.history.replaceState(null, '', pathname.replace(/\/+$/, '') + search + hash)

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
