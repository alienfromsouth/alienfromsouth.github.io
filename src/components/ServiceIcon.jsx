const PATHS = {
  site: <><rect x="8" y="14" width="104" height="68" rx="6" /><path d="M8 30h104M18 22h.1M26 22h.1M20 44h38M20 54h28M20 66h18M72 42h28v28H72z" /></>,
  store: <><path d="M20 34h80l-6 48H26z" /><path d="M44 44V28a16 16 0 0 1 32 0v16M46 64l10 9 18-19" /></>,
  app: <><rect x="8" y="14" width="104" height="68" rx="6" /><path d="M38 14v68M16 30h14M16 42h14M16 54h14M50 70V54M64 70V38M78 70V48M92 70V30" /></>,
  design: <><path d="M16 78C30 20 90 20 104 78" /><path d="M10 72h12v12H10zM98 72h12v12H98zM54 28h12v12H54zM20 34h80" /></>,
  care: <><path d="M60 12l40 14v22c0 20-16 32-40 40-24-8-40-20-40-40V26z" /><path d="M34 50h14l7-14 11 28 7-14h13" /></>,
}

/* Line drawing of a service, for browsers without WebGL (otherwise the pixel form is shown, see Services.jsx) */
export default function ServiceIcon({ name }) {
  return <svg viewBox="0 0 120 96" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{PATHS[name]}</svg>
}
