/*
  Makes the flat UFO picture turn like a real, round object (WebGL2).
  The picture is split into light (soft shading, stays still) and skin (panels, windows, lamps). The skin is wrapped around the
  round body, so details slide across the front, squeeze together at the edges and disappear behind it, under a light that does not move.
    const ufo = createUfo(canvas, pictureUrl)      null when WebGL2 is missing
    ufo.draw(angle, speed)                         angle in radians, speed in radians per second (for motion blur)
*/
const TAU = Math.PI * 2, SKIN = 1024
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`
const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform sampler2D light, skin, shape; uniform float angle, blur, time, rimY, rimC, rimR, aspect;
const float PI = 3.14159265;
void main() {
  vec4 l = texture(light, uv);
  if (l.a < .01) { o = vec4(0.); return; }
  vec2 row = texture(shape, vec2(.5, uv.y)).rg;                       // middle and half width of the body at this height
  float s = clamp((uv.x - row.x) / max(row.y, .001), -.998, .998), th = asin(s);
  vec3 d = vec3(0.);
  for (int i = 0; i < 7; i++) d += texture(skin, vec2((th - angle + (float(i) / 6. - .5) * blur) / (2. * PI), uv.y)).rgb;
  d *= 2. / 7.;
  vec3 c = l.rgb * mix(vec3(1.), d, 1. - .55 * smoothstep(.9, 1., abs(s)));
  c *= 1.04 + .16 * smoothstep(.45, 0., abs(s + .35)) * smoothstep(1., .2, uv.y);          // fixed highlight from the upper left
  vec3 lamps = vec3(0.);
  for (int i = 0; i < 12; i++) {                                       // lamps on the rim: they travel round and go out of sight behind
    float a = float(i) / 12. * 2. * PI + angle, front = cos(a);
    if (front < .02) continue;
    vec2 q = (uv - vec2(rimC + rimR * sin(a), rimY + .055 * front)) * vec2(aspect, 1.);
    float squeeze = max(.35, front), e = length(q / vec2(squeeze, 1.));
    lamps += mix(vec3(1., .78, .42), vec3(1., .45, .75), mod(float(i), 3.) < .5 ? 1. : 0.) * (smoothstep(.05, .018, e) * 1.1 + exp(-e * e * 160.) * .5) * (.35 + .65 * front) * (.75 + .25 * sin(time * 5. + float(i) * 2.1));
  }
  c += lamps;
  o = vec4(min(c, 1.) * l.a, l.a);
}`

/* picture -> { light, skin, shape } */
function unwrap(img) {
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0)
  const src = g.getImageData(0, 0, W, H).data, at = (x, y) => (y * W + x) * 4

  // outline: middle and half width of every row, smoothed so neighbouring rows turn together
  let mid = [], half = []
  for (let y = 0; y < H; y++) {
    let a = 0, b = W - 1
    while (a < W && src[at(a, y) + 3] < 110) a++
    while (b > a && src[at(b, y) + 3] < 110) b--
    mid.push(b - a < 8 ? NaN : (a + b) / 2); half.push(b - a < 8 ? NaN : (b - a) / 2)
  }
  const known = mid.map((v, i) => (isNaN(v) ? -1 : i)).filter(i => i >= 0), first = known[0], end = known[known.length - 1]
  const fill = list => list.map((v, i) => list[Math.min(end, Math.max(first, i))] || v)
  const soften = list => list.map((_, i) => { let s = 0, n = 0; for (let k = -3; k <= 3; k++) { const v = list[i + k]; if (v) { const w = 4 - Math.abs(k); s += v * w; n += w } } return s / n })
  mid = soften(fill(mid)); half = soften(fill(half))

  // light = wide sideways blur, skin = picture / light
  const light = new Uint8Array(W * H * 4), detail = new Float32Array(W * H * 3), reach = Math.round(W * 0.1)
  for (let y = 0; y < H; y++) {
    let line = Float32Array.from({ length: W * 4 }, (_, i) => { const p = at(0, y) + i, a = src[p | 3] / 255; return (i & 3) === 3 ? a : src[p] * a })
    for (let pass = 0; pass < 2; pass++) {
      const next = new Float32Array(W * 4)
      for (let k = 0; k < 4; k++) {
        let sum = 0
        for (let x = -reach; x < W; x++) { if (x + reach < W) sum += line[(x + reach) * 4 + k]; if (x - reach - 1 >= 0) sum -= line[(x - reach - 1) * 4 + k]; if (x >= 0) next[x * 4 + k] = sum }
      }
      line = next
    }
    for (let x = 0; x < W; x++) {
      const w = Math.max(1e-4, line[x * 4 + 3]), i = at(x, y)
      for (let k = 0; k < 3; k++) { const v = line[x * 4 + k] / w; light[i + k] = v; detail[(y * W + x) * 3 + k] = src[i + 3] > 120 ? Math.min(2, (src[i + k] + 6) / (v + 6)) : 1 }
      light[i + 3] = src[i + 3]
    }
  }
  // the photo only shows the front half; two copies a quarter turn apart are blended where each one is stretched, which gives a seamless full turn
  const skin = new Uint8Array(SKIN * H * 4)
  const wrap = v => v - Math.PI * Math.floor((v + Math.PI / 2) / Math.PI)
  for (let y = 0; y < H; y++) for (let i = 0; i < SKIN; i++) {
    const t1 = wrap(i / SKIN * TAU), t2 = wrap(i / SKIN * TAU + Math.PI / 2)
    let w = Math.min(1, Math.max(0, (Math.abs(t1) - 0.6) / 0.37)); w = w * w * (3 - 2 * w)
    const p1 = Math.round(Math.min(W - 1, Math.max(0, mid[y] + half[y] * 0.97 * Math.sin(t1)))), p2 = Math.round(Math.min(W - 1, Math.max(0, mid[y] + half[y] * 0.97 * Math.sin(t2))))
    for (let k = 0; k < 3; k++) skin[(y * SKIN + i) * 4 + k] = Math.min(255, (detail[(y * W + p1) * 3 + k] * (1 - w) + detail[(y * W + p2) * 3 + k] * w) * 127.5)
    skin[(y * SKIN + i) * 4 + 3] = 255
  }
  const shape = new Float32Array(H * 4)
  for (let y = 0; y < H; y++) shape.set([(mid[y] + 0.5) / W, half[y] / W, 0, 1], y * 4)
  const rim = half.indexOf(Math.max(...half))
  return { W, H, light, skin, shape, rim: [rim / H, mid[rim] / W, half[rim] / W] }
}

/* the unwrapped picture is kept, so every UFO after the first one is free */
const kept = {}
export const loadUfo = url => (kept[url] ??= (async () => { const img = new Image(); img.src = url; await img.decode(); return unwrap(img) })())

export default function createUfo(canvas, url) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s) }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('UFO:', gl.getProgramInfoLog(prog)); return null }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0)
  const at = name => gl.getUniformLocation(prog, name)
  const uAngle = at('angle'), uBlur = at('blur'), uTime = at('time')
  let ready = false
  loadUfo(url).then(m => {
    const texture = (unit, name, w, h, data, float, repeat) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA, w, h, 0, gl.RGBA, float ? gl.FLOAT : gl.UNSIGNED_BYTE, data)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.uniform1i(at(name), unit)
    }
    texture(0, 'light', m.W, m.H, m.light); texture(1, 'skin', SKIN, m.H, m.skin, false, true); texture(2, 'shape', 1, m.H, m.shape, true)
    gl.uniform1f(at('rimY'), m.rim[0]); gl.uniform1f(at('rimC'), m.rim[1]); gl.uniform1f(at('rimR'), m.rim[2] * 0.93); gl.uniform1f(at('aspect'), m.W / m.H)
    ready = true
  }).catch(() => {})
  return {
    draw(angle, speed) {
      if (!ready) return
      const w = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)), h = Math.round(w * 147 / 573)
      if (!w) return
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h) }
      gl.uniform1f(uAngle, angle % TAU); gl.uniform1f(uBlur, Math.min(0.3, speed / 60)); gl.uniform1f(uTime, performance.now() / 1000)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
