import { sprites } from './sprites.js'

/*
  South Invaders: a small pixel shooter. Everything is in game pixels; the canvas is then enlarged with hard edges.
  createGame(canvas, { onChange }) returns { start, pause, resume, setMuted, destroy }.
  onChange gets { state: 'title' | 'play' | 'pause' | 'over', score, best, lives, wave, power, note }.
*/
const STEP = 1 / 60
const BEST = 'south-invaders-best'
const ROWS = [
  { kind: 'pink', hp: 2, pts: 40 }, { kind: 'green', hp: 2, pts: 30 }, { kind: 'yellow', hp: 1, pts: 20 }, { kind: 'blue', hp: 1, pts: 10 },
]
const FIRE = ['#ffffff', '#ffd84a', '#ff8a2b', '#f0344f', '#8b2a6b']
const rnd = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } } }

export function createGame(cv, { onChange }) {
  const g = cv.getContext('2d'), S = sprites(), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const keys = new Set()
  let W = 0, H = 0, scale = 1, raf = 0, last = 0, acc = 0, time = 0, shake = 0, muted = false, audio = null
  let ship, foes, shots, bolts, rocks, drops, bits, stars = [], form
  const st = { state: 'title', score: 0, best: +store.get(BEST) || 0, lives: 3, wave: 1, power: '', note: '' }
  const tell = () => onChange({ ...st })

  /* ---- sound: short synth blips ---- */
  const beep = (from, to, len, type = 'square', vol = 0.05) => {
    if (muted || !audio) return
    const t = audio.currentTime, o = audio.createOscillator(), a = audio.createGain()
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len)
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(a).connect(audio.destination); o.start(t); o.stop(t + len)
  }

  /* ---- size ---- */
  const resize = () => {
    const vw = cv.parentElement.clientWidth, vh = cv.parentElement.clientHeight
    if (!vw || !vh) return
    scale = Math.max(1, Math.floor(Math.min(vh / 200, vw / 170)))
    const ow = W, oh = H
    W = Math.ceil(vw / scale); H = Math.ceil(vh / scale)
    cv.width = W; cv.height = H; cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px'
    g.imageSmoothingEnabled = false
    stars = Array.from({ length: Math.round(W * H / 700) }, () => ({ x: rnd(0, W), y: rnd(0, H), v: rnd(6, 34), c: Math.random() < 0.12 ? '#ff74b4' : Math.random() < 0.3 ? '#9cf1ff' : '#ffffff' }))
    if (ship && ow) { ship.x = clamp(ship.x * W / ow, 8, W - 8); ship.y = clamp(ship.y * H / oh, H * 0.4, H - 14); ship.tx = ship.x; ship.ty = ship.y }
  }

  /* ---- setup ---- */
  const newWave = () => {
    const n = st.wave
    bolts = []
    if (n % 5 === 0) {
      const hp = 40 + n * 6
      foes = [{ kind: 'boss', hp, max: hp, pts: 1000, x: W / 2, y: -30, t: 0, cool: 2, w: 58, h: 22 }]
      say('Mothership')
    } else {
      const cols = clamp(Math.floor((W - 34) / 22), 4, 9), rows = clamp(2 + Math.floor((n - 1) / 2), 2, 4)
      foes = []
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const k = ROWS[r + 4 - rows]
        foes.push({ ...k, max: k.hp, cx: (c - (cols - 1) / 2) * 21, cy: r * 19, x: W / 2 + (c % 2 ? 1 : -1) * W * 0.7, y: -30 - r * 20, delay: (r * cols + c) * 0.05, t: 0, mode: 'enter', w: 14, h: 13 })
      }
      say('Wave ' + n)
    }
    form = { t: 0, y: W < 260 ? 62 : 34, dive: 2.5 }                       // lower on phones, clear of the buttons
    tell()
  }
  let noteT = 0
  const say = s => { st.note = s; noteT = 1.8 }

  const start = () => {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)() } catch { /* no sound */ } }
    audio?.resume?.()?.catch(() => {})                                       // closing the game can cut this short
    ship = { x: W / 2, y: H - 30, tx: W / 2, ty: H - 30, cool: 0, safe: 2, triple: 0, shield: 0, firing: false }
    shots = []; bolts = []; rocks = []; drops = []; bits = []
    Object.assign(st, { state: 'play', score: 0, lives: 3, wave: 1, power: '' })
    keys.clear(); newWave()
  }
  const pause = () => { if (st.state === 'play') { st.state = 'pause'; keys.clear(); if (ship) ship.firing = false; tell() } }
  const resume = () => { if (st.state === 'pause') { st.state = 'play'; tell() } }

  /* ---- effects ---- */
  const boom = (x, y, n, power = 1) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), v = rnd(8, 70) * power
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.25, 0.75), s: Math.random() < 0.3 ? 3 : 2 })
    }
  }
  const hits = (a, b, aw, ah, bw, bh) => Math.abs(a.x - b.x) * 2 < aw + bw && Math.abs(a.y - b.y) * 2 < ah + bh
  const hurt = () => {
    if (ship.safe > 0) return
    if (ship.shield > 0) { ship.shield = 0; ship.safe = 1; beep(500, 120, 0.2, 'triangle', 0.08); return }
    boom(ship.x, ship.y, 40, 1.4); if (!calm) shake = 0.35
    beep(220, 40, 0.5, 'sawtooth', 0.08)
    st.lives--; ship.triple = 0
    if (st.lives <= 0) {
      st.state = 'over'
      if (st.score > st.best) { st.best = st.score; store.set(BEST, st.best); st.note = 'New best' } else st.note = ''
    } else { ship.safe = 2.2; ship.x = ship.tx = W / 2; ship.y = ship.ty = H - 30 }
    tell()
  }
  const kill = f => {
    st.score += f.pts; boom(f.x, f.y, f.kind === 'boss' ? 130 : 16, f.kind === 'boss' ? 1.8 : 1)
    beep(f.kind === 'boss' ? 300 : 420, 60, f.kind === 'boss' ? 0.9 : 0.16, 'square', 0.05)
    if (f.kind === 'boss' && !calm) shake = 0.6
    if (f.kind === 'boss' || Math.random() < 0.09) drops.push({ x: f.x, y: f.y, kind: f.kind === 'boss' ? 'heart' : ['star', 'star', 'shield', 'shield', 'heart'][Math.floor(Math.random() * 5)] })
    tell()
  }
  const aimed = (f, v, spread = 0) => {
    const a = Math.atan2(ship.y - f.y, ship.x - f.x) + spread
    bolts.push({ x: f.x, y: f.y + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v })
  }

  /* ---- one step of play ---- */
  const update = dt => {
    const n = st.wave
    // ship: keys push the target, pointer sets it, the ship glides there
    const kx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), ky = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0)
    if (kx || ky) { ship.tx = ship.x + kx * 14; ship.ty = ship.y + ky * 12 }
    ship.tx = clamp(ship.tx, 8, W - 8); ship.ty = clamp(ship.ty, H * 0.4, H - 14)
    const ease = 1 - Math.exp(-13 * dt)
    ship.x += (ship.tx - ship.x) * ease; ship.y += (ship.ty - ship.y) * ease
    ship.safe -= dt; ship.cool -= dt
    if (ship.triple > 0) ship.triple -= dt
    const power = ship.triple > 0 ? 'triple' : ship.shield > 0 ? 'shield' : ''
    if (power !== st.power) { st.power = power; tell() }
    if ((ship.firing || keys.has('fire')) && ship.cool <= 0) {
      ship.cool = 0.17
      for (const vx of ship.triple > 0 ? [-55, 0, 55] : [0]) shots.push({ x: ship.x, y: ship.y - 9, vx })
      beep(900, 300, 0.07, 'square', 0.022)
    }

    for (const s of shots) { s.y -= 260 * dt; s.x += s.vx * dt }
    for (const b of bolts) { b.x += b.vx * dt; b.y += b.vy * dt }

    // formation
    form.t += dt; form.dive -= dt
    const sway = Math.sin(form.t * 0.8) * Math.max(4, (W - 21 * 9) / 2 - 12) * 0.6, sink = Math.min(H * 0.22, form.t * 0.9)
    if (form.dive <= 0) {
      const ready = foes.filter(f => f.mode === 'hold')
      if (ready.length) { const f = ready[Math.floor(Math.random() * ready.length)]; f.mode = 'dive'; f.t = 0; f.vx = clamp((ship.x - f.x) * 0.6, -60, 60) }
      form.dive = Math.max(0.55, 2.6 - n * 0.2)
    }
    for (const f of foes) {
      f.t += dt; if (f.flash > 0) f.flash -= dt
      if (f.kind === 'boss') {
        f.y += (form.y + 10 - f.y) * dt * 1.2; f.x = W / 2 + Math.sin(f.t * 0.7) * (W / 2 - 36); f.cool -= dt
        if (f.cool <= 0) { const wild = f.hp < f.max / 2; for (const a of wild ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0, 0.3]) aimed(f, 75 + n * 2, a); f.cool = wild ? 1 : 1.4; beep(200, 90, 0.15, 'sawtooth', 0.04) }
        continue
      }
      const hx = W / 2 + f.cx + sway, hy = form.y + f.cy + sink
      if (f.mode === 'enter') {
        if (f.t > f.delay) { const k = 1 - Math.exp(-3.2 * dt); f.x += (hx - f.x) * k; f.y += (hy - f.y) * k; if (Math.abs(f.x - hx) + Math.abs(f.y - hy) < 3) f.mode = 'hold' }
      } else if (f.mode === 'hold') {
        f.x = hx; f.y = hy
        if (Math.random() < dt * (0.012 + n * 0.006)) aimed(f, 62 + n * 4)
      } else {
        f.y += (70 + n * 5) * dt; f.x += (f.vx + Math.sin(f.t * 5) * 45) * dt
        if (f.y > H + 16) { f.y = -20; f.x = hx; f.mode = 'enter'; f.delay = 0; f.t = 0 }
      }
    }

    if (Math.random() < dt * (0.1 + n * 0.03)) rocks.push({ x: rnd(10, W - 10), y: -10, vx: rnd(-14, 14), vy: rnd(45, 80), hp: 3 })
    for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; if (r.flash > 0) r.flash -= dt }
    for (const d of drops) d.y += 38 * dt

    // collisions
    for (const s of shots) {
      for (const f of foes) if (!s.dead && f.hp > 0 && hits(s, f, 2, 7, f.w, f.h)) { s.dead = true; f.hp--; f.flash = 0.07; if (f.hp <= 0) kill(f) }
      for (const r of rocks) if (!s.dead && r.hp > 0 && hits(s, r, 2, 7, 12, 12)) { s.dead = true; r.hp--; r.flash = 0.07; if (r.hp <= 0) { st.score += 15; boom(r.x, r.y, 14); beep(180, 50, 0.15, 'triangle', 0.08); tell() } }
    }
    for (const b of bolts) if (hits(b, ship, 3, 3, 7, 9)) { b.dead = true; hurt() }
    for (const f of foes) if (f.hp > 0 && hits(f, ship, f.w - 3, f.h - 3, 8, 10)) { if (f.kind !== 'boss' && ship.safe <= 0) { f.hp = 0; kill(f) } hurt() }
    for (const r of rocks) if (r.hp > 0 && hits(r, ship, 10, 10, 8, 10)) { if (ship.safe <= 0) { r.hp = 0; boom(r.x, r.y, 14) } hurt() }
    for (const d of drops) if (hits(d, ship, 9, 9, 13, 13)) {
      d.dead = true; beep(400, 1200, 0.22, 'triangle', 0.08)
      if (d.kind === 'star') { ship.triple = 9; say('Triple shot') } else if (d.kind === 'shield') { ship.shield = 1; say('Shield') } else { st.lives = Math.min(5, st.lives + 1); say('Extra life') }
      tell()
    }
    shots = shots.filter(s => !s.dead && s.y > -8); bolts = bolts.filter(b => !b.dead && b.y < H + 6 && b.y > -20 && b.x > -6 && b.x < W + 6)
    foes = foes.filter(f => f.hp > 0); rocks = rocks.filter(r => r.hp > 0 && r.y < H + 10); drops = drops.filter(d => !d.dead && d.y < H + 8)
    if (!foes.length && st.state === 'play') { st.wave++; newWave() }
  }

  /* ---- drawing ---- */
  const put = (img, x, y, k = 1) => g.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k / 2), img.width * k, img.height * k)
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
  const draw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#1c0a30'; g.fillRect(0, 0, W, H)
    if (shake > 0) g.translate(Math.round(rnd(-2, 2)), Math.round(rnd(-2, 2)))
    put(S.planet, W * 0.84, H * 0.3); put(S.moon, W * 0.12, H * 0.62)
    for (const s of stars) box(s.x, s.y, 1, s.v > 26 ? 2 : 1, s.c)
    if (!ship) return
    for (const d of drops) put(S[d.kind], d.x, d.y + Math.sin(time * 6) * 1.5)
    for (const r of rocks) { put(r.flash > 0 ? S.hit.rock : S.rock, r.x, r.y); box(r.x - 1, r.y - 11, 3, 3, '#ff8a2b'); box(r.x, r.y - 15, 2, 3, '#f0344f') }
    for (const f of foes) {
      const img = f.flash > 0 ? S.hit[f.kind] : S[f.kind]
      put(img, f.x, f.y, f.kind === 'boss' ? 2 : 1)
      if (f.kind === 'boss') { const w = Math.min(120, W - 60); box((W - w) / 2, H - 6, w, 3, '#4c418f'); box((W - w) / 2, H - 6, Math.round(w * f.hp / f.max), 3, '#ff74b4') }
    }
    for (const s of shots) { box(s.x - 1, s.y - 3, 2, 7, '#ff74b4'); box(s.x - 1, s.y - 3, 2, 2, '#ffffff') }
    for (const b of bolts) { box(b.x - 2, b.y - 2, 4, 4, '#94e03f'); box(b.x - 1, b.y - 1, 2, 2, '#ffffff') }
    if (st.state !== 'over' && (ship.safe <= 0 || Math.floor(time * 12) % 2)) {
      const f = Math.floor(time * 20) % 2 ? 5 : 3
      box(ship.x - 4, ship.y + 7, 2, f, '#ff8a2b'); box(ship.x + 3, ship.y + 7, 2, f, '#ff8a2b'); box(ship.x - 4, ship.y + 7, 2, 2, '#ffd84a'); box(ship.x + 3, ship.y + 7, 2, 2, '#ffd84a')
      put(S.ship, ship.x, ship.y)
      if (ship.shield > 0) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28 + time * 2; box(ship.x + Math.cos(a) * 13, ship.y + Math.sin(a) * 13, 2, 2, '#9cf1ff') }
    }
    for (const b of bits) box(b.x, b.y, b.s, b.s, FIRE[Math.min(4, Math.floor(b.t / b.life * 5))])
  }

  const frame = now => {
    raf = requestAnimationFrame(frame)
    acc += Math.min(0.1, (now - last) / 1000); last = now
    while (acc >= STEP) {
      acc -= STEP
      if (st.state === 'pause') continue
      time += STEP; shake -= STEP
      for (const s of stars) { s.y += s.v * STEP * (calm ? 0.3 : 1); if (s.y > H) { s.y = -2; s.x = rnd(0, W) } }
      if (bits) { for (const b of bits) { b.t += STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.vx *= 0.97; b.vy *= 0.97 } bits = bits.filter(b => b.t < b.life) }
      if (st.state === 'play') { if (noteT > 0 && (noteT -= STEP) <= 0) { st.note = ''; tell() } update(STEP) }
    }
    draw()
  }

  /* ---- input ---- */
  const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire' }
  const keydown = e => {
    if (e.code === 'KeyP') { st.state === 'pause' ? resume() : pause(); return }
    const k = MAP[e.code]
    if (!k || st.state !== 'play') return
    e.preventDefault(); keys.add(k)
  }
  const keyup = e => keys.delete(MAP[e.code])
  let touch = null
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale } }
  const pdown = e => {
    if (st.state !== 'play') return
    const p = at(e); ship.firing = true; cv.setPointerCapture?.(e.pointerId)
    if (e.pointerType !== 'mouse') touch = { x: p.x, y: p.y, sx: ship.x, sy: ship.y }     // finger drags the ship from where it is, so it never hides it
  }
  const pmove = e => {
    if (st.state !== 'play') return
    const p = at(e)
    if (e.pointerType === 'mouse') { ship.tx = p.x; ship.ty = p.y } else if (touch) { ship.tx = touch.sx + (p.x - touch.x) * 1.25; ship.ty = touch.sy + (p.y - touch.y) * 1.25 }
  }
  const pup = () => { touch = null; if (ship) ship.firing = false }
  const away = () => { if (document.hidden) pause() }

  window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup)
  window.addEventListener('blur', pause); document.addEventListener('visibilitychange', away)
  cv.addEventListener('pointerdown', pdown); cv.addEventListener('pointermove', pmove)
  cv.addEventListener('pointerup', pup); cv.addEventListener('pointercancel', pup)
  const ro = new ResizeObserver(resize); ro.observe(cv.parentElement)
  resize(); tell(); last = performance.now(); raf = requestAnimationFrame(frame)

  return {
    start, pause, resume,
    setMuted(m) { muted = m },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); audio?.close?.()
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', away)
    },
  }
}
