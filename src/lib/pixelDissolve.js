/*
  Draws every frame of the Shots page on one WebGL canvas laid over the grid.
  Changing picture: the image melts into a pixelated blur that spills over the frame's edges, random blocks flip
  from the old picture to the new one, then it sharpens again. It can be reversed at any moment.
*/
const SWAP = 0.95, LOAD = 1.2          // seconds
export const BLEED = 56                // px the blur may spill outside a frame

const VERT = `#version 300 es
void main(){ gl_Position = vec4(vec2[3](vec2(-1.,-1.), vec2(3.,-1.), vec2(-1.,3.))[gl_VertexID], 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uA, uB;
uniform vec4 uRect;                    // frame in CSS px: x, y, width, height (from the canvas' top left)
uniform vec4 uCropA, uCropB;           // picture area shown: offset xy, size zw
uniform float uOut;                    // 1 = another photo is being previewed: out of focus
uniform float uDpr, uH, uT, uLoad, uSeed, uTexA, uTexB;
out vec4 color;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr - uRect.xy, size = uRect.zw;
  float soft = max(sin(3.14159 * uT), 1. - uLoad);                     // 0 = sharp, 1 = fully dissolved
  float bs = size.x / 13.;
  vec2 block = floor(p / bs);
  float h = hash(block + uSeed), h2 = hash(block + uSeed + 17.);
  float th = .14 + .72 * h;
  bool second = uT > th;
  if (uLoad < 1. && uLoad < th * .9) discard;                          // blocks that have not arrived yet

  float cell = floor(1. + soft * 5.5);
  vec2 q = cell > 1. ? (floor(p / cell) + .5) * cell : p;
  if (h2 < .5 && uT > 0. && uT < 1. && abs(uT - th) < .13) q = (block + .5) * bs;      // some blocks go flat as they flip

  float r = max(pow(soft, 1.4) * .13, uOut * .055) * size.x;
  vec4 crop = second ? uCropB : uCropA;
  vec4 sum = vec4(0.);
  if (r < .4) {
    vec2 f = q / size;
    if (f.x < 0. || f.y < 0. || f.x > 1. || f.y > 1.) discard;
    vec2 uv = crop.xy + f * crop.zw;
    sum = vec4((second ? texture(uB, uv) : texture(uA, uv)).rgb, 1.);
  } else {
    float lod = log2(max(1., r * .4 / size.x * crop.z * (second ? uTexB : uTexA)));
    for (int i = 0; i < 28; i++) {
      float k = sqrt((float(i) + .5) / 28.), a = float(i) * 2.39996;
      vec2 f = (q + vec2(cos(a), sin(a)) * k * r) / size;
      if (f.x < 0. || f.y < 0. || f.x > 1. || f.y > 1.) continue;
      vec2 uv = crop.xy + f * crop.zw;
      sum += vec4((second ? textureLod(uB, uv, lod) : textureLod(uA, uv, lod)).rgb, 1.);
    }
    if (sum.a < .5) discard;
    sum /= 28.;
  }
  float cover = sum.a, alpha = r < .4 ? 1. : smoothstep(0., .95, cover);
  if (cell > 1.) {
    vec2 g = abs(fract(p / cell) - .5);
    float m = max(g.x, g.y);
    if (m > .5 * smoothstep(0., .85, cover) + .02) discard;            // towards the edges cells shrink to dots
    alpha = sqrt(cover) * (1. - .3 * soft * step(.36, m));             // faint grid lines
  }
  color = vec4(sum.rgb / cover * alpha, alpha);
}`

const compile = (gl, type, src) => {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
  return s
}
const ease = t => t * t * (3 - 2 * t)
const clamp = v => Math.min(1, Math.max(0, v))

/* host: the positioned grid. els: one element per frame. data: frames from data/shots.js. Returns null without WebGL 2. */
export function createDissolve(host, els, data, onReady) {
  const cv = document.createElement('canvas')
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const prog = gl.createProgram()
  try {
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
  } catch (e) { console.warn('Shots: using plain pictures.', e); return null }
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.SCISSOR_TEST)
  const u = {}
  for (const n of ['uA', 'uB', 'uRect', 'uCropA', 'uCropB', 'uOut', 'uDpr', 'uH', 'uT', 'uLoad', 'uSeed', 'uTexA', 'uTexB']) u[n] = gl.getUniformLocation(prog, n)
  gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1)
  cv.className = 'shots-canvas'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv)

  const items = data.map((pair, i) => ({ pair, tex: [], t: 0, want: 0, out: 0, wantOut: 0, load: 0, wait: 0.1 + i * 0.14, zoom: 0, x: 0, y: 0, tx: 0, ty: 0, dirty: true }))
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, dead = false

  const texture = async src => {
    const img = new Image(); img.src = src; await img.decode()
    if (dead) return null
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return { t, w: img.naturalWidth, h: img.naturalHeight }
  }

  const resize = () => {
    W = host.offsetWidth + BLEED * 2; H = host.offsetHeight + BLEED * 2; dpr = Math.min(2.5, (window.devicePixelRatio || 1) * 1.5)      // extra detail, so it stays crisp when the camera zooms in
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'
    items.forEach((it, i) => { const e = els[i]; it.r = [e.offsetLeft + BLEED, e.offsetTop + BLEED, e.offsetWidth, e.offsetHeight]; it.dirty = true })
  }

  /* the part of a picture that fills the frame; the pointer slides it, so the cropped sides can be seen too */
  const crop = (it, k) => {
    const tex = it.tex[k], ia = tex.w / tex.h, fa = it.r[2] / it.r[3], z = 1 + 0.07 * it.zoom, focus = it.pair[k].focus
    const w = (ia > fa ? fa / ia : 1) / z, h = (ia > fa ? 1 : ia / fa) / z
    const at = (f, m) => m < 0 ? f * (1 + m) : f + (1 - f) * m
    return [(1 - w) * at(focus[0], it.x), (1 - h) * at(focus[1], it.y), w, h]
  }

  const draw = it => {
    const [x, y, w, h] = it.r, sx = Math.floor((x - BLEED) * dpr), sy = Math.floor(cv.height - (y + h + BLEED) * dpr)
    gl.viewport(0, 0, cv.width, cv.height)
    gl.scissor(sx, sy, Math.ceil((w + BLEED * 2) * dpr), Math.ceil((h + BLEED * 2) * dpr))
    if (!it.load) return
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.tex[0].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, it.tex[1].t)
    gl.uniform4f(u.uRect, x, y, w, h); gl.uniform4f(u.uCropA, ...crop(it, 0)); gl.uniform4f(u.uCropB, ...crop(it, 1))
    gl.uniform1f(u.uOut, it.out); gl.uniform1f(u.uT, ease(it.t)); gl.uniform1f(u.uLoad, ease(it.load)); gl.uniform1f(u.uSeed, 3 + items.indexOf(it) * 7)
    gl.uniform1f(u.uTexA, it.tex[0].w); gl.uniform1f(u.uTexB, it.tex[1].w)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const frame = now => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    let dirty = false
    for (const it of items) {
      if (it.tex.length < 2) continue
      if (it.wait > 0) { it.wait -= dt; continue }
      if (it.load < 1) { it.load = clamp(it.load + dt / LOAD); it.dirty = true }
      if (it.t !== it.want) { it.t = clamp(it.t + Math.sign(it.want - it.t) * Math.min(dt / SWAP, Math.abs(it.want - it.t))); it.dirty = true }
      const k = 1 - Math.exp(-5 * dt)                                  // the picture glides after the pointer
      for (const [a, b] of [['zoom', it.want], ['out', it.wantOut], ['x', it.tx], ['y', it.ty]]) if (Math.abs(b - it[a]) > 0.0005) { it[a] += (b - it[a]) * k; it.dirty = true }
      dirty ||= it.dirty
    }
    if (!dirty) return
    // neighbouring frames may share bleed space, so redraw them all together
    gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uH, cv.height)
    gl.scissor(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    for (const it of items) { if (it.tex.length === 2) draw(it); it.dirty = false }
  }

  const ro = new ResizeObserver(resize); ro.observe(host)
  resize()
  Promise.all(items.map(async it => {
    const pair = await Promise.all(it.pair.map(s => texture(s.src)))
    if (!dead) it.tex = pair
  })).then(() => { if (!dead) onReady(true) }, () => { if (!dead) onReady(false) })
  last = performance.now(); raf = requestAnimationFrame(frame)

  return {
    show(i, second, blurred) { items[i].want = second ? 1 : 0; items[i].wantOut = blurred ? 1 : 0; if (!second) items[i].tx = items[i].ty = 0 },
    point(i, x, y) { items[i].tx = x; items[i].ty = y },               // -1 .. 1 from the frame's centre
    destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
