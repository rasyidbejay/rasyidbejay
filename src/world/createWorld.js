// A planet made of dots, drawn with plain WebGL2. Scrolling moves the camera around it.
import { smoothstep, spread } from './noise'
import { RADIUS, PANELS, flight } from './config'
import { createTouch } from './createTouch'
import { DOTS_VERT, DOTS_FRAG, PANEL_VERT, PANEL_FRAG, CORE_VERT, CORE_FRAG } from './shaders'

const NOISE = 0.35
const LENS = 2.75
const TAU = Math.PI * 2
const rnd = Math.random
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// 1 while a panel is near enough to read, 0 while it is loose dots. d is the angle left to reach it.
const sharpness = (d) => (1 - smoothstep(0.62, 0.86, d)) * smoothstep(0.1, 0.3, d)

const CODE = [
  ['{'],
  ['  "@type": ', '"Person",'],
  ['  "name":'],
  ['    ', '"Rashid Abdullah",'],
  ['  "address":'],
  ['    ', '"Kuala Lumpur",'],
  ['  "knowsAbout": ['],
  ['    ', '"Web development",'],
  ['    ', '"SEO", "AEO", "GEO"'],
  ['  ]'],
  ['}'],
]

function pixels(source, width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(source, 0, 0, width, height)
  return x.getImageData(0, 0, width, height)
}

function loadImage(src) {
  const i = new Image()
  i.src = src
  return i.decode().then(() => i)
}

function drawCode() {
  const c = document.createElement('canvas')
  c.width = 1000
  c.height = 900
  const x = c.getContext('2d', { willReadFrequently: true })
  x.font = '600 50px ui-monospace, Menlo, Consolas, monospace'
  CODE.forEach(([plain, value], i) => {
    const y = 70 + i * 78
    x.fillStyle = '#78a2ff'
    x.fillText(plain, 10, y)
    if (value) {
      x.fillStyle = '#ff8a4c'
      x.fillText(value, 10 + x.measureText(plain).width, y)
    }
  })
  return c
}

/**
 * Returns a function that stops the world and frees everything, or null if WebGL2 is missing.
 * onOpen receives a project id when its picture is tapped, onTap any other tap, onSpin the start of a drag.
 * onFrame receives { speed, height, forming, chapter } on every drawn frame, for the sound.
 */
export function createWorld(canvas, { small, still, images, onFrame, onOpen, onTap, onSpin }) {
  const gl = canvas.getContext('webgl2', { antialias: false })
  if (!gl) return null

  const root = document.documentElement
  const isDark = () => root.getAttribute('data-theme') === 'dark'
  const density = small ? 0.55 : 1
  const stops = flight(small)
  const abort = new AbortController()
  const { signal } = abort
  const trash = []
  let stopped = false
  let raf = 0
  let dirty = true

  /* ---------- WebGL helpers ---------- */

  const program = (vert, frag, names) => {
    const p = gl.createProgram()
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
      gl.deleteShader(s)
    }
    gl.linkProgram(p)
    trash.push(() => gl.deleteProgram(p))
    const u = {}
    for (const n of names) u[n] = gl.getUniformLocation(p, n)
    return { p, u }
  }

  const vertexArray = (attributes, index) => {
    const vao = gl.createVertexArray()
    trash.push(() => gl.deleteVertexArray(vao))
    gl.bindVertexArray(vao)
    const buffer = (target, data) => {
      const b = gl.createBuffer()
      trash.push(() => gl.deleteBuffer(b))
      gl.bindBuffer(target, b)
      gl.bufferData(target, data, gl.STATIC_DRAW)
    }
    attributes.forEach(({ data, size, type = gl.FLOAT, normal = false }, i) => {
      buffer(gl.ARRAY_BUFFER, data)
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, size, type, normal, 0, 0)
    })
    if (index) buffer(gl.ELEMENT_ARRAY_BUFFER, index)
    return vao
  }

  const camera = ['V', 'eye', 'asp', 'F']
  let dots, sharp, core
  try {
    dots = program(DOTS_VERT, DOTS_FRAG, [...camera, 't', 'noise', 'px', 'lite', 'vel', 'mouse', 'wave', 'obj'])
    sharp = program(PANEL_VERT, PANEL_FRAG, [...camera, 'k', 'ar', 'dk'])
    core = program(CORE_VERT, CORE_FRAG, camera)
  } catch {
    trash.forEach((f) => f())
    return null
  }

  /* ---------- Dots ---------- */

  const HILLS = 0
  const PANEL = 1
  const STARS = 2
  const sets = []
  const panels = []

  const addSet = (pos, col, count, options) => {
    const random = new Uint8Array(count * 4)
    for (let i = 0; i < random.length; i++) random[i] = rnd() * 256
    const bytes = { size: 4, type: gl.UNSIGNED_BYTE, normal: true }
    const vao = vertexArray([
      { data: pos, size: 4 },
      { data: col, ...bytes },
      { data: random, ...bytes },
    ])
    sets.push({ vao, count, ...options })
    dirty = true
  }

  // make() returns [x, y, z, looseness, r, g, b]
  const addDots = (amount, make, options) => {
    const count = Math.floor(amount * density)
    const pos = new Float32Array(count * 4)
    const col = new Uint8Array(count * 4)
    for (let i = 0; i < count; i++) {
      const [x, y, z, loose, r, g, b] = make()
      pos.set([x, y, z, loose], i * 4)
      col.set([r, g, b, 255], i * 4)
    }
    addSet(pos, col, count, options)
  }

  // Stands a flat shape upright on the planet at the given angle
  const side = small ? 0 : 1.85
  const scale = small ? 0.5 : 1
  const base = RADIUS + (small ? 1.15 : 1.32)
  const stand = (angle, x, y, z) => {
    const h = base + y * scale
    const d = z * scale
    return [
      x * scale + side,
      Math.cos(angle) * h + Math.sin(angle) * d,
      -Math.sin(angle) * h + Math.cos(angle) * d,
    ]
  }

  const addPanel = (source, angle, width, height, y0, { isCode = false, opens } = {}) => {
    const texture = gl.createTexture()
    trash.push(() => gl.deleteTexture(texture))
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const ext = gl.getExtension('EXT_texture_filter_anisotropic')
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    const uv = [0, 0, 1, 0, 0, 1, 1, 1]
    const corners = []
    for (let i = 0; i < 8; i += 2) corners.push(...stand(angle, (uv[i] - 0.5) * width, (0.5 - uv[i + 1]) * height + y0, 0))
    const vao = vertexArray([
      { data: new Float32Array(corners), size: 3 },
      { data: new Float32Array(uv), size: 2 },
    ])
    panels.push({ texture, vao, angle, ratio: width / height, isCode, opens, corners })
  }

  const addPicture = (image, angle, width, amount, dot, opens) => {
    const w = 640
    const h = Math.round((640 * image.naturalHeight) / image.naturalWidth)
    const { data } = pixels(image, w, h)
    const height = (width * h) / w
    const make = () => {
      const x = rnd() * w
      const y = rnd() * h
      const i = ((y | 0) * w + (x | 0)) * 4
      const u = x / w - 0.5
      const v = 0.5 - y / h
      const edge = Math.max(Math.abs(u), Math.abs(v)) * 2
      const light = (data[i] + data[i + 1] + data[i + 2]) / 765
      const p = stand(angle, u * width, v * height, (1 - light) * 0.05 + spread() * 0.004)
      return [...p, edge > 0.93 ? (edge - 0.93) * 4 * rnd() : 0, data[i], data[i + 1], data[i + 2]]
    }
    addDots(amount, make, { kind: PANEL, size: dot, angle, sharpens: true })
    addPanel(image, angle, width, height, 0, { opens })
  }

  // Work that is not finished yet: a page that is still half dust
  const addUnfinished = () => {
    const lines = [2.2, 1.7, 2]
    addDots(
      26000,
      () => {
        const q = rnd()
        let x = (rnd() - 0.5) * 3.5
        let y = (rnd() - 0.5) * 2.5
        if (q < 0.34) {
          if (rnd() < 0.58) y = rnd() < 0.5 ? -1.25 : 1.25
          else x = rnd() < 0.5 ? -1.75 : 1.75
        } else if (q < 0.6) {
          const k = (rnd() * 3) | 0
          y = 0.75 - k * 0.42 + rnd() * 0.16
          x = -1.4 + rnd() * lines[k]
        }
        const loose = clamp((x + 0.5) / 1.8, 0, 1) * 1.3 * rnd() + (q > 0.6 ? rnd() * 0.6 : 0)
        return [...stand(PANELS.soon, x, y, spread() * 0.03), loose, 120, 170, 255]
      },
      { kind: PANEL, size: 0.75, angle: PANELS.soon },
    )
  }

  const addCode = () => {
    const c = drawCode()
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
    const ink = []
    for (let i = 0; i < c.width * c.height; i++) if (data[i * 4 + 3] > 140) ink.push(i)
    const width = 3.35
    const height = 2.75
    const y0 = -0.12
    addDots(
      70000,
      () => {
        const i = ink[(rnd() * ink.length) | 0]
        const x = (((i % c.width) + rnd()) / c.width - 0.5) * width
        const y = (0.5 - (((i / c.width) | 0) + rnd()) / c.height) * height + y0
        const behind = rnd() < 0.07
        const p = stand(PANELS.code, x, y, behind ? -rnd() * 0.35 : spread() * 0.015)
        return [...p, behind ? rnd() * 0.06 : 0, data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
      },
      { kind: PANEL, size: small ? 0.42 : 0.52, angle: PANELS.code, sharpens: true },
    )
    addPanel(c, PANELS.code, width, height, y0, { isCode: true })
  }

  const addStars = () =>
    addDots(
      9000,
      () => {
        const x = rnd() * 2 - 1
        const a = rnd() * TAU
        const q = Math.sqrt(1 - x * x)
        const r = 11.6 + rnd() ** 2 * 13
        return [x * r, q * Math.cos(a) * r, q * Math.sin(a) * r, 0, 0, 0, 0]
      },
      { kind: STARS, size: 0.6 },
    )

  const ball = (() => {
    const rows = 64
    const cols = 128
    const r = 9.3
    const v = []
    const index = []
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const a = (i / rows) * Math.PI
        const b = (j / cols) * TAU
        v.push(Math.cos(a) * r, Math.sin(a) * Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r)
        if (i < rows && j < cols) {
          const k = i * (cols + 1) + j
          index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1)
        }
      }
    }
    return { vao: vertexArray([{ data: new Float32Array(v), size: 3 }], new Uint16Array(index)), count: index.length }
  })()

  // The planet arrives first, then the panels one by one
  const worker = new Worker(new URL('./ground.worker.js', import.meta.url), { type: 'module' })
  const groundSize = { cap: 1, all: 1, path: 0.72 }
  worker.onmessage = ({ data: { key, count, pos, col } }) => {
    if (!stopped) addSet(pos, col, count, { kind: HILLS, size: groundSize[key], ground: key })
  }
  worker.postMessage(
    [
      ['cap', 150000],
      ['all', 210000],
      ['path', 130000],
    ].map(([key, n]) => ({ key, count: Math.floor(n * density) })),
  )

  const pause = () => new Promise((r) => setTimeout(r, 30))
  const build = async () => {
    addStars()
    const load = (src) => loadImage(src).catch(() => null)
    const [rb, gist] = await Promise.all([load(images.rbnetwork), load(images.gist)])
    const size = small ? 0.55 : 0.8
    for (const step of [
      () => rb && addPicture(rb, PANELS.rbnetwork, 3.6, 75000, size, 'rbnetwork'),
      () => gist && addPicture(gist, PANELS.gist, 4.1, 80000, size * 1.4, 'gist'),
      addUnfinished,
      () => rb && addPicture(rb, PANELS.page, 3.6, 75000, size),
      addCode,
    ]) {
      if (stopped) return
      step()
      await pause()
    }
  }
  build()

  /* ---------- Camera path, tied to where the sections sit on the page ---------- */

  let xs = []
  let slopes = []
  const measure = () => {
    const vh = window.innerHeight
    xs = stops.map(([id], i) => {
      const el = document.getElementById(id)
      if (!el || i === 0) return i
      const r = el.getBoundingClientRect()
      const top = r.top + window.scrollY
      if (i === stops.length - 1) return top
      return top + (small ? r.height - vh : (r.height - vh) / 2)
    })
    for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + 1)
    // Smooth curve through every stop that never overshoots, so the flight does not pause or turn back
    slopes = [1, 2, 3, 4].map((c) => {
      const m = xs.slice(1).map((x, i) => (stops[i + 1][c] - stops[i][c]) / (x - xs[i]))
      return xs.map((_, i) => {
        const a = m[i - 1]
        const b = m[i]
        return i === 0 || i === m.length || a * b <= 0 ? 0 : (2 * a * b) / (a + b)
      })
    })
    dirty = true
  }
  const cameraAt = (scroll) => {
    const y = clamp(scroll, 0, xs[xs.length - 1])
    let i = 0
    while (i < xs.length - 2 && y > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i]
    const s = (y - xs[i]) / h
    const s2 = s * s
    const s3 = s2 * s
    return [1, 2, 3, 4].map(
      (c, j) =>
        (2 * s3 - 3 * s2 + 1) * stops[i][c] +
        (s3 - 2 * s2 + s) * h * slopes[j][i] +
        (3 * s2 - 2 * s3) * stops[i + 1][c] +
        (s3 - s2) * h * slopes[j][i + 1],
    )
  }
  measure()
  const resize = new ResizeObserver(measure)
  resize.observe(document.body)
  const theme = new MutationObserver(() => {
    dirty = true
  })
  theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] })

  /* ---------- Drawing ---------- */

  const touch = createTouch(canvas, {
    signal,
    onSpin: () => onSpin?.(),
    onTap: (x, y) => {
      const id = pictureAt(x, y)
      if (id) return onOpen?.(id)
      if (!still) touch.ripple(x, y)
      onTap?.(x)
    },
  })

  let y = window.scrollY
  let speed = 0
  let time = 0
  let last = 0
  let turnX = 0
  let turnY = 0
  let cursorX = 9
  let cursorY = 9
  let push = 0
  let greeted = false
  let lens = null
  let width = 0
  let height = 0
  // Slower devices get fewer dots and pixels
  let quality = 1
  let slow = 0
  let frames = 0

  // The project whose sharp picture is under this point of the screen, if any
  const pictureAt = (x, y) => {
    if (!lens || lens.altitude > 5) return null
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    for (const p of panels) {
      if (!p.opens || sharpness(p.angle - lens.angle) < 0.5) continue
      const xs = []
      const ys = []
      for (let i = 0; i < 12; i += 3) {
        const v = [0, 1, 2].map((k) => p.corners[i + k] - lens.eye[k])
        const w = dot(v, lens.f)
        if (w < 0.2) return null
        xs.push((dot(v, lens.r) * LENS) / w / lens.aspect)
        ys.push((dot(v, lens.u) * LENS) / w)
      }
      if (x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys)) return p.opens
    }
    return null
  }

  const draw = (now) => {
    const real = (now - last) / 1000 || 0
    const dt = Math.min(0.05, real)
    last = now
    const before = y
    y += (window.scrollY - y) * (still ? 1 : 1 - Math.exp(-dt * 7))
    if (Math.abs(window.scrollY - y) < 0.3) y = window.scrollY
    if (still && !dirty && y === before) return
    dirty = false

    if (!still) {
      time += dt
      if (real < 0.5 && time > 3) {
        slow += real
        if (++frames === 45) {
          if (slow / frames > 0.026 && quality > 0.4) quality *= 0.78
          slow = 0
          frames = 0
        }
      }
      const e = 1 - Math.exp(-dt * 3)
      if (touch.hovering) {
        turnX += (touch.x - turnX) * e
        turnY += (touch.y - turnY) * e
      }
      // Dots part around the mouse, and a little more around a finger because it hides them
      const near = touch.pressing || touch.hovering
      const follow = push < 0.05 ? 1 : 1 - Math.exp(-dt * (touch.pressing ? 18 : 8))
      if (near) {
        cursorX += (touch.x - cursorX) * follow
        cursorY += (touch.y - cursorY) * follow
      }
      push += ((touch.pressing ? 1.7 : near ? 1 : 0) - push) * (1 - Math.exp(-dt * 6))
    }
    const pace = dt ? Math.min(1, Math.abs(y - before) / dt / window.innerHeight / 2.2) : 0

    const dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75) * (quality < 1 ? Math.max(0.6, quality) : 1)
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr))
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr))
    if (w !== width || h !== height) {
      canvas.width = width = w
      canvas.height = height = h
      gl.viewport(0, 0, w, h)
    }

    const [angle, flying, tilt, sideways] = cameraAt(y)
    const altitude = flying + Math.sin(time * 0.5) * 0.04
    const ground = 1 - smoothstep(4, 7.5, altitude)
    const whirl = still ? 0 : touch.step(dt, ground)
    speed += (Math.min(1, pace + whirl * 0.09) - speed) * (1 - Math.exp(-dt * 5))
    if (!greeted && time > 2.6 && !still) {
      greeted = true
      if (y < 40) touch.ripple(0.4, small ? 0.25 : 0)
    }

    // Turning the camera around the planet's upright axis looks like the planet spinning
    const heading = touch.spin + (still ? 0 : (1 - ground) * Math.sin(time * 0.12) * 0.35)
    const ch = Math.cos(heading)
    const sh = Math.sin(heading)
    const up = [0, Math.cos(angle), -Math.sin(angle)]
    const north = [0, -Math.sin(angle), -Math.cos(angle)]
    const ahead = [sh, north[1] * ch, north[2] * ch]
    const right = [ch, -north[1] * sh, -north[2] * sh]
    const pitch = ((tilt + turnY * 2.5) * Math.PI) / 180
    const yaw = turnX * 0.07 + (still ? 0 : Math.sin(time * 0.23) * 0.012)
    const cp = Math.cos(pitch)
    const sp = Math.sin(pitch)
    const cy = Math.cos(yaw)
    const sy = Math.sin(yaw)
    const f0 = ahead.map((v, i) => v * cp + up[i] * sp)
    const u0 = up.map((v, i) => v * cp - ahead[i] * sp)
    const f = f0.map((v, i) => v * cy + right[i] * sy)
    const r = right.map((v, i) => v * cy - f0[i] * sy)
    const view = [r[0], u0[0], -f[0], r[1], u0[1], -f[1], r[2], u0[2], -f[2]]
    const eye = up.map((v, i) => v * (RADIUS + altitude) + right[i] * sideways)
    lens = { r, u: u0, f, eye, aspect: w / h, angle, altitude }
    const dark = isDark()

    const bind = ({ p, u }) => {
      gl.useProgram(p)
      gl.uniformMatrix3fv(u.V, false, view)
      gl.uniform3fv(u.eye, eye)
      gl.uniform1f(u.asp, w / h)
      gl.uniform1f(u.F, LENS)
    }

    const [br, bg, bb] = dark ? [0.031, 0.035, 0.043] : [0.914, 0.922, 0.925]
    gl.clearColor(br, bg, bb, 1)
    gl.enable(gl.DEPTH_TEST)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

    bind(core)
    gl.colorMask(false, false, false, false)
    gl.bindVertexArray(ball.vao)
    gl.drawElements(gl.TRIANGLES, ball.count, gl.UNSIGNED_SHORT, 0)
    gl.colorMask(true, true, true, true)

    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE)

    if (altitude < 5) {
      bind(sharp)
      for (let i = panels.length - 1; i >= 0; i--) {
        const p = panels[i]
        const k = sharpness(p.angle - angle)
        if (k <= 0) continue
        gl.uniform1f(sharp.u.k, k)
        gl.uniform1f(sharp.u.ar, p.ratio)
        gl.uniform1f(sharp.u.dk, p.isCode && !dark ? 0.62 : 1)
        gl.bindTexture(gl.TEXTURE_2D, p.texture)
        gl.bindVertexArray(p.vao)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }

    bind(dots)
    gl.uniform1f(dots.u.t, time)
    gl.uniform1f(dots.u.noise, NOISE)
    gl.uniform1f(dots.u.px, clamp(h / 440, 1.4, 4))
    gl.uniform1f(dots.u.lite, dark ? 0 : 1)
    gl.uniform1f(dots.u.vel, still ? 0 : speed)
    gl.uniform3f(dots.u.mouse, cursorX, cursorY, push)
    gl.uniform4fv(dots.u.wave, touch.waves)

    let forming = 0
    for (const s of sets) {
      let size = s.size
      const d = s.angle - angle
      if (s.kind === PANEL) {
        forming = Math.max(forming, Math.exp(-(((d - 0.74) / 0.09) ** 2)))
        if (altitude > 5 || d < -0.2 || d > 1.5) continue
        size *= 1 - smoothstep(3.4, 5, altitude)
      } else if (s.kind === HILLS) {
        if (altitude > 4) size *= 1 + Math.min(1, (altitude - 4) / 4) * 0.55
        if (s.ground === 'path') {
          if (altitude > 6) continue
          size *= 1 - smoothstep(4, 6, altitude)
        }
        if (s.ground === 'cap') {
          if (altitude < 2.4 || (angle > 1.2 && angle < 5)) continue
          size *= smoothstep(2.4, 4.5, altitude)
        }
      }
      gl.uniform4f(dots.u.obj, s.kind, size, small ? 0.22 : 0.7, s.sharpens ? sharpness(d) : 0)
      gl.bindVertexArray(s.vao)
      gl.drawArrays(gl.POINTS, 0, Math.floor(s.count * quality))
    }

    let chapter = 0
    while (chapter < xs.length - 1 && y >= xs[chapter + 1] - window.innerHeight * 0.25) chapter++
    if (touch.hovering) root.toggleAttribute('data-opens', Boolean(pictureAt(touch.x, touch.y)))
    onFrame?.({ speed, height: altitude, forming, chapter })
  }

  const loop = (now) => {
    if (stopped) return
    draw(now)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    worker.terminate()
    abort.abort()
    root.removeAttribute('data-opens')
    root.removeAttribute('data-spinning')
    resize.disconnect()
    theme.disconnect()
    trash.forEach((free) => free())
  }
}
