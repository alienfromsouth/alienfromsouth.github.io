/*
  The body on the home page: one cloud of pixels that rebuilds itself into different forms (WebGL2, all motion runs on the GPU).
    const body = createBody(canvas, box, photoUrl, { fade, morph })     null when WebGL2 is missing
                                                       photoUrl is only needed for 'face'; fade: where forms dissolve (1 = bottom of the box); morph: ms
    body.to('bag')                                     change form: face, planet, or one of the drawings in `signs`
    body.suck(p, x, y)                                 p 0 -> 1: everything is pulled up to the point x, y (screen pixels)
  `box` is the element the form is fitted into. Forms use units where the box is 2 high, with 0,0 in its middle and y pointing up.
*/
const MORPH = 1700            // ms from one form to the next
const SMALL = window.innerWidth < 760
const ROWS = SMALL ? 84 : 96      // lines of text in the face
const CHARS = '.:-=+ivcxoaX%#8@'   // 16 characters, light to heavy
const TAU = Math.PI * 2

const VERT = `#version 300 es
in vec4 a, b, r, mark; in vec2 tint;
uniform float morph, time, S, dpr, force, suck, stars, fadeY; uniform vec2 res, mid, mouse, apex, lean, rotA, rotB;
out float vTint, vAlpha; flat out float vChar;
vec3 turn(vec3 p, vec2 w) {
  float c = cos(w.x), s = sin(w.x); p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  c = cos(w.y); s = sin(w.y); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}
void main() {
  vec2 px; float size;
  vTint = tint.x; vAlpha = 1.; vChar = 0.;
  if (stars > .5) {
    px = fract(a.xy + vec2(time * .0025 * (.4 + r.x), 0.)) * res + lean * (10. + 34. * r.y);
    size = a.w * (.55 + .45 * sin(time * (.6 + r.z) + r.w * 6.28)); vAlpha = .7;
  } else {
    float k = clamp(morph * 1.75 - r.x * .75, 0., 1.); k = k * k * (3. - 2. * k);
    vec3 p = mix(turn(a.xyz, rotA + lean * .45), turn(b.xyz, rotB + lean * .45), k);
    float loose = sin(k * 3.14159);
    p += (r.yzw - .5) * loose * 1.25; p.xy += vec2(-p.y, p.x) * loose * .55;       // swirl apart on the way
    p.xy += (.0022 + .03 * loose) * sin(time * 1.3 + r.yz * 6.28);
    float near = 1. / (1. - .3 * p.z);
    px = mid + vec2(p.x, -p.y) * S * near;
    size = mix(a.w, b.w, k) * S * near * mix(1., smoothstep(-.75, .35, p.z), .6);
    vTint = mix(tint.x, tint.y, k);
    vChar = k < .5 ? mark.x : mark.z;                                             // 0 = plain square, 1..16 = a character
    vAlpha = (1. - .93 * smoothstep(fadeY - 60., fadeY + 10., px.y)) * mix(mark.y, mark.w, k);
  }
  vec2 d = px - mouse; float l = length(d), f = exp(-l * l / 5200.) * force;
  px += d / max(l, 1.) * f * (22. + 60. * r.y); vTint = max(vTint, smoothstep(.25, .8, f));
  float wait = clamp((px.y - apex.y) / (res.y * .8), 0., 1.) * .6 + r.x * .3 + stars * .1, q = clamp((suck * 1.95 - wait) / .9, 0., 1.);
  q *= q;
  px = vec2(mix(px.x, apex.x, q) + sin(q * 8. + r.y * 6.28) * 60. * q * (1. - q), mix(px.y, apex.y, q));
  size *= (1. - .7 * q) * (1. - step(.995, q)); vAlpha = mix(vAlpha, 1., min(1., q * 6.));
  gl_Position = vec4(px / res * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = size * dpr;
  if (size * dpr < .35) gl_Position = vec4(2., 2., 2., 1.);
}`
const FRAG = `#version 300 es
precision mediump float; in float vTint, vAlpha; flat in float vChar; uniform vec3 ink, pink; uniform sampler2D font; out vec4 o;
void main() {
  float a = vAlpha, n = vChar - 1.;
  if (n > -.5) a *= min(1., texture(font, (vec2(mod(n, 4.), floor(n / 4. + .01)) + gl_PointCoord) / 4.).a * 1.7);
  if (a < .01) discard;
  o = vec4(mix(ink, pink, clamp(vTint, 0., 1.)) * a, a);
}`

const pad = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }) }
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/* every form is a list of points [x, y, z, size, tint, character, strength]; without a character a point is a square */
function face(img, dark) {
  const wide = 0.6                                          // characters are taller than wide
  const cols = Math.round(ROWS * img.width / img.height / wide), g = pad(cols, ROWS), out = [], step = 2.04 / ROWS
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cols, ROWS)
  const d = g.getImageData(0, 0, cols, ROWS).data
  const tones = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 130) tones.push(d[i])
  tones.sort((a, b) => a - b)
  const low = tones[Math.floor(tones.length * 0.03)] / 255, high = tones[Math.floor(tones.length * 0.96)] / 255
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4, cover = d[i + 3] / 255
    if (cover < 0.3) continue
    const tone = Math.min(1, Math.max(0, (d[i] / 255 - low) / (high - low))), l = (dark ? Math.pow(tone, 0.85) : 1 - tone) * cover
    const n = Math.min(CHARS.length - 1, Math.floor(l * CHARS.length))
    const dx = (x / cols - 0.52) / 0.3, dy = (y / ROWS - 0.45) / 0.5
    out.push([(x + 0.5 - cols * 0.52) * step * wide, 0.95 - (y + 0.5) * step, 0.3 * Math.sqrt(Math.max(0, 1 - dx * dx * 0.7 - dy * dy * 0.7)) - 0.12, step * 1.12, 0, n + 1, 0.42 + 0.58 * l])
  }
  return out
}

/* flat drawings become thick 3D signs: white = main colour, red = pink */
function sign(paint) {
  const N = 104, g = pad(N, N), out = [], step = 1.72 / N            // 2 would fill the box
  g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; g.scale(N / 100, N / 100)
  paint(g)
  const d = g.getImageData(0, 0, N, N).data
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4
    if (d[i + 3] < 128) continue
    const tint = d[i + 1] < 128 ? 1 : 0, X = (x - N / 2 + 0.5) * step, Y = (N / 2 - y - 0.5) * step + 0.1
    out.push([X, Y, 0.14, step * 0.72, tint], [X, Y, -0.14, step * 0.5, tint])
    if (Math.random() < 0.35) out.push([X, Y, (Math.random() - 0.5) * 0.28, step * 0.5, tint])
  }
  return out
}
const RED = '#f00'
const ARROW = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oooooo#', '#oooo###', '#o##o#', '##.#oo#', '#...#o#', '.....##']
const signs = {
  cursor: g => ARROW.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.fillStyle = c === 'o' ? RED : '#fff'; g.fillRect(24 + x * 6.6, 5 + y * 6.6, 6.7, 6.7) } })),
  code: g => {
    g.lineWidth = 11
    g.beginPath(); g.moveTo(27, 27); g.lineTo(7, 50); g.lineTo(27, 73); g.moveTo(73, 27); g.lineTo(93, 50); g.lineTo(73, 73); g.stroke()
    g.strokeStyle = RED; g.beginPath(); g.moveTo(58, 18); g.lineTo(42, 82); g.stroke()
  },
  bag: g => {
    g.beginPath(); g.moveTo(20, 34); g.lineTo(80, 34); g.lineTo(87, 90); g.lineTo(13, 90); g.closePath(); g.fill()
    g.lineWidth = 6; g.beginPath(); g.moveTo(35, 34); g.bezierCurveTo(35, 4, 65, 4, 65, 34); g.stroke()
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 10; g.beginPath(); g.arc(50, 50, 17, 0.1, Math.PI - 0.1); g.stroke()
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = RED; g.lineWidth = 6; g.beginPath(); g.arc(50, 50, 17, 0.1, Math.PI - 0.1); g.stroke()
  },
  // the services
  site: g => {
    g.lineWidth = 5; g.strokeRect(6, 16, 88, 66); g.fillRect(6, 16, 88, 13)
    g.fillRect(15, 39, 34, 8); g.fillRect(15, 52, 28, 4); g.fillRect(15, 60, 31, 4)
    g.fillStyle = RED; g.fillRect(57, 39, 28, 33); g.fillRect(15, 69, 17, 6)
  },
  app: g => {
    g.lineWidth = 5; g.strokeRect(6, 16, 88, 66); g.fillRect(6, 16, 20, 66)
    g.fillRect(35, 26, 24, 6); g.fillRect(66, 26, 20, 6)
    g.fillStyle = RED; [[36, 18], [49, 30], [62, 23], [75, 38]].forEach(([x, h]) => g.fillRect(x, 75 - h, 9, h))
  },
  design: g => {
    g.lineWidth = 7; g.strokeStyle = RED; g.beginPath(); g.moveTo(12, 80); g.bezierCurveTo(24, 6, 76, 6, 88, 80); g.stroke()
    g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(12, 24); g.lineTo(88, 24); g.stroke()
    ;[[12, 80], [88, 80], [50, 24]].forEach(([x, y]) => g.fillRect(x - 8, y - 8, 16, 16))
    ;[12, 88].forEach(x => { g.beginPath(); g.arc(x, 24, 5.5, 0, TAU); g.fill() })
  },
  care: g => {
    g.lineWidth = 7; g.beginPath(); g.moveTo(50, 7); g.lineTo(88, 21); g.lineTo(88, 48); g.bezierCurveTo(88, 72, 70, 86, 50, 94); g.bezierCurveTo(30, 86, 12, 72, 12, 48); g.lineTo(12, 21); g.closePath(); g.stroke()
    g.strokeStyle = RED; g.beginPath(); g.moveTo(24, 52); g.lineTo(38, 52); g.lineTo(46, 34); g.lineTo(56, 68); g.lineTo(63, 52); g.lineTo(76, 52); g.stroke()
  },
}
signs.store = signs.bag
function planet() {
  const out = [], n = 6500
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, w = Math.sqrt(1 - y * y), t = i * 2.399963, x = Math.cos(t) * w, z = Math.sin(t) * w
    const band = Math.sin(y * 11 + Math.sin(t % TAU * 2) * 0.5), spot = (x - 0.6) ** 2 + (y - 0.25) ** 2 * 3 + (z - 0.7) ** 2 < 0.13
    out.push([x * 0.6, y * 0.6, z * 0.6, spot ? 0.017 : 0.007 + 0.007 * (band + 1), spot ? 1 : 0])
  }
  for (let i = 0; i < 5000; i++) {
    const q = Math.random(), rad = 0.8 + 0.42 * q, t = Math.random() * TAU
    if (q > 0.52 && q < 0.62) continue
    out.push([Math.cos(t) * rad, (Math.random() - 0.5) * 0.015, Math.sin(t) * rad, 0.012, 1])
  }
  return out
}

const COUNT = SMALL ? 13000 : 21000
// a list of points -> exactly COUNT of them, roughly in the same top-to-bottom order for every form, so pixels travel in streams
const pack = pts => {
  const pos = new Float32Array(COUNT * 4), tint = new Float32Array(COUNT), mark = new Float32Array(COUNT * 2)
  const dust = 170 / Math.max(170, COUNT - pts.length)
  const pick = pts.map(p => [Math.random(), p]).sort((x, y) => x[0] - y[0]).slice(0, COUNT).map(e => e[1])
  while (pick.length < COUNT) {                              // spare pixels: a few float around, the rest wait unseen
    const t = Math.random() * TAU, q = 0.95 + Math.random() * 0.7
    pick.push([Math.cos(t) * q * 1.2, Math.sin(t) * q * 0.8, (Math.random() - 0.5) * 0.8, Math.random() < dust ? 0.012 : 0, Math.random() < 0.4 ? 1 : 0])
  }
  pick.map(p => [p[1] + (Math.random() - 0.5) * 0.9, p]).sort((x, y) => x[0] - y[0]).forEach(([, p], i) => { pos.set(p.slice(0, 4), i * 4); tint[i] = p[4]; mark[i * 2] = p[5] || 0; mark[i * 2 + 1] = p[6] ?? 1 })
  return { pos, tint, mark }
}

/* everything except the face looks the same for everyone, so it is worked out once */
const ready = {}
const shape = name => (ready[name] ??= pack(name === 'planet' ? planet() : sign(signs[name])))
export const prepare = name => { shape(name) }

export default function createBody(canvas, box, photo, { fade: fadeAt = 0.84, morph = MORPH } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const scheme = window.matchMedia('(prefers-color-scheme: dark)')
  const STARS = SMALL ? 130 : 320

  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s) }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('Shapeshifter:', gl.getProgramInfoLog(prog)); return null }
  gl.useProgram(prog)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) })

  const cloud = () => {
    const vao = gl.createVertexArray(), buf = {}
    gl.bindVertexArray(vao)
    for (const [name, n] of [['a', 4], ['b', 4], ['r', 4], ['mark', 4], ['tint', 2]]) {
      buf[name] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name])
      const at = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0)
    }
    return { vao, put: (name, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW) } }
  }
  const noise = n => Float32Array.from({ length: n * 4 }, Math.random)
  // all characters in one 4 x 4 picture
  const letters = pad(256, 256)
  letters.fillStyle = '#fff'; letters.font = '700 62px Consolas, "DejaVu Sans Mono", Menlo, monospace'; letters.textAlign = 'center'; letters.textBaseline = 'middle'
  ;[...CHARS].forEach((c, i) => letters.fillText(c, (i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 34))
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letters.canvas); gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const main = cloud(), sky = cloud(), R = noise(COUNT)
  main.put('r', R); sky.put('r', noise(STARS))
  const skyAt = new Float32Array(STARS * 4), skyTint = new Float32Array(STARS * 2)
  for (let i = 0; i < STARS; i++) { skyAt.set([Math.random(), Math.random(), 0, 1.5 + 2.5 * Math.random() ** 3], i * 4); skyTint[i * 2] = Math.random() < 0.22 ? 1 : 0 }
  sky.put('mark', new Float32Array(STARS * 4)); sky.put('a', skyAt); sky.put('b', skyAt); sky.put('tint', skyTint)

  const forms = {}
  let img = null
  const form = name => (name === 'face' ? (forms.face ??= pack(face(img, dark))) : shape(name))

  let dark = true
  const colours = () => {
    const g = pad(1, 1), css = getComputedStyle(canvas)
    const read = v => { g.fillStyle = css.getPropertyValue(v).trim() || '#888'; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(c => c / 255) }
    const ink = read('--ink')
    dark = ink[0] > 0.5
    gl.uniform3fv(U.ink, ink); gl.uniform3fv(U.pink, read('--frame'))
  }
  colours()

  // the first form gathers itself out of the whole sky
  const start = new Float32Array(COUNT * 4)
  for (let i = 0; i < COUNT; i++) start.set([(Math.random() - 0.5) * 7, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 1.6, Math.random() < 0.12 ? 0.012 : 0], i * 4)
  let A = { pos: start, tint: new Float32Array(COUNT), mark: new Float32Array(COUNT * 2).map((_, i) => i % 2) }, B = A, nameA = '', nameB = ''
  let m = 1, raf = 0, last = 0, time = 0, wanted = null, dead = false
  const send = () => {
    main.put('a', A.pos); main.put('b', B.pos)
    const t = new Float32Array(COUNT * 2), k = new Float32Array(COUNT * 4)
    for (let i = 0; i < COUNT; i++) { t[i * 2] = A.tint[i]; t[i * 2 + 1] = B.tint[i]; k.set([A.mark[i * 2], A.mark[i * 2 + 1], B.mark[i * 2], B.mark[i * 2 + 1]], i * 4) }
    main.put('tint', t); main.put('mark', k)
  }
  send()
  const to = name => {
    if (!img) { wanted = name; return }
    if (name === nameB) return
    if (m < 1 && m > 0) {                                      // interrupted half way: carry on from where the pixels are now
      const pos = new Float32Array(COUNT * 4), tint = new Float32Array(COUNT), mark = new Float32Array(COUNT * 2)
      for (let i = 0; i < COUNT; i++) { const k = smooth(0, 1, m * 1.75 - R[i * 4] * 0.75); for (let c = 0; c < 4; c++) pos[i * 4 + c] = A.pos[i * 4 + c] * (1 - k) + B.pos[i * 4 + c] * k; tint[i] = A.tint[i] * (1 - k) + B.tint[i] * k; mark[i * 2] = (k < 0.5 ? A : B).mark[i * 2]; mark[i * 2 + 1] = A.mark[i * 2 + 1] * (1 - k) + B.mark[i * 2 + 1] * k }
      A = { pos, tint, mark }
    } else A = B
    nameA = nameB; nameB = name; B = form(name); m = calm ? 1 : 0
    send()
  }

  const mouse = { x: -999, y: -999, tx: -999, ty: -999, f: 0, tf: 0 }, lean = { x: 0, y: 0 }, pull = { p: 0, x: 0, y: 0 }
  let W = 0, H = 0, dpr = 1, fade = fadeAt
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height)
  }
  const spin = name => (name === 'planet' ? [time * 0.45, 0.42] : name === 'face' ? [Math.sin(time * 0.5) * 0.13, 0] : [Math.sin(time * 0.75) * 0.5, Math.sin(time * 0.5) * 0.08])

  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (!calm) time += dt
    if (img && m < 1) m = Math.min(1, m + dt * 1000 / morph)
    const ease = v => 1 - Math.exp(-v * dt)
    if (mouse.f < 0.02) { mouse.x = mouse.tx; mouse.y = mouse.ty }
    mouse.x += (mouse.tx - mouse.x) * ease(11); mouse.y += (mouse.ty - mouse.y) * ease(11); mouse.f += (mouse.tf - mouse.f) * ease(5)
    const seen = mouse.tf > 0
    lean.x += ((seen ? mouse.tx / W - 0.5 : 0) - lean.x) * ease(3); lean.y += ((seen ? mouse.ty / H - 0.5 : 0) - lean.y) * ease(3)
    const c = canvas.getBoundingClientRect(), b = box.getBoundingClientRect()
    if (c.bottom < 0 || c.top > window.innerHeight) { raf = requestAnimationFrame(frame); return }      // scrolled away: nothing to draw
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(U.res, W, H); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.time, time)
    gl.uniform2f(U.mid, b.left - c.left + b.width / 2, b.top - c.top + b.height / 2); gl.uniform1f(U.S, b.height / 2)
    fade += ((nameB === 'face' ? 0.95 : fadeAt) - fade) * ease(3)      // how far down the box the form dissolves; the face needs its chin
    gl.uniform1f(U.fadeY, b.top - c.top + b.height * fade)
    gl.uniform2f(U.mouse, mouse.x, mouse.y); gl.uniform1f(U.force, mouse.f); gl.uniform2f(U.lean, lean.x, lean.y)
    gl.uniform1f(U.suck, pull.p); gl.uniform2f(U.apex, pull.x - c.left, pull.y - c.top)
    gl.uniform2fv(U.rotA, spin(nameA)); gl.uniform2fv(U.rotB, spin(nameB)); gl.uniform1f(U.morph, m)
    gl.uniform1f(U.stars, 1); gl.bindVertexArray(sky.vao); gl.drawArrays(gl.POINTS, 0, STARS)
    gl.uniform1f(U.stars, 0); gl.bindVertexArray(main.vao); gl.drawArrays(gl.POINTS, 0, COUNT)
    raf = requestAnimationFrame(frame)
  }

  const move = e => { const c = canvas.getBoundingClientRect(); mouse.tx = e.clientX - c.left; mouse.ty = e.clientY - c.top; mouse.tf = 1 }
  const leave = () => { mouse.tf = 0 }
  const lift = e => { if (e.pointerType !== 'mouse') leave() }
  const repaint = () => { colours(); delete forms.face; if (nameB === 'face' && img) { B = form('face'); send() } }
  window.addEventListener('resize', resize); window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift)
  document.documentElement.addEventListener('mouseleave', leave); scheme.addEventListener('change', repaint)
  resize(); last = performance.now(); raf = requestAnimationFrame(frame)

  const pic = new Image()
  if (photo) pic.src = photo
  else img = pic
  if (photo) pic.decode().then(() => pic, () => { const c = pad(4, 4).canvas; return c }).then(p => { if (dead) return; img = p; if (wanted) to(wanted) })

  return {
    to,
    suck(p, x, y) { Object.assign(pull, { p, x, y }) },
    destroy() {
      dead = true; cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize); window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', lift); window.removeEventListener('pointercancel', lift)
      document.documentElement.removeEventListener('mouseleave', leave); scheme.removeEventListener('change', repaint)
    },
  }
}
