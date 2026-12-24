// Builds the dots of the planet off the main thread, so the page stays responsive while it loads.
import { noise, smoothstep, spread } from './noise'
import { RADIUS } from './config'

const TAU = Math.PI * 2
const SUN = [-0.5, 0.6, 0.62]
const clamp01 = (v) => Math.max(0, Math.min(1, v))

function hill(x, y, z) {
  const broad = noise(x * 3.1 + 9, y * 3.1, z * 3.1)
  const ridge = 1 - Math.abs(noise(x * 6.3, y * 6.3 + 5, z * 6.3))
  const small = noise(x * 13, y * 13, z * 13 + 3)
  const fine = noise(x * 30, y * 30, z * 30)
  // Hills are lower along x = 0, which is where the camera flies
  const v =
    (broad * 0.62 + (ridge * ridge - 0.45) * 0.62 + small * 0.2 + fine * 0.07) *
    (0.42 + 0.58 * smoothstep(0.04, 0.3, Math.abs(x)))
  return v < -0.25 ? -0.25 - 0.25 * Math.tanh((-0.25 - v) * 3) : v
}

// Direction on the unit sphere for each group of dots
const PLACE = {
  all() {
    const x = Math.random() * 2 - 1
    const a = Math.random() * TAU
    const q = Math.sqrt(1 - x * x)
    return [x, q * Math.cos(a), -q * Math.sin(a)]
  },
  path() {
    const x = Math.max(-0.95, Math.min(0.95, spread() * 0.34))
    const a = 0.2 + Math.random() * 5.3
    const q = Math.sqrt(1 - x * x)
    return [x, q * Math.cos(a), -q * Math.sin(a)]
  },
  cap() {
    const y = 1 - Math.pow(Math.random(), 0.8) * 0.95
    const a = Math.random() * TAU
    const q = Math.sqrt(1 - y * y)
    return [q * Math.cos(a), y, q * Math.sin(a)]
  },
}

self.onmessage = ({ data }) => {
  for (const { key, count } of data) {
    const pos = new Float32Array(count * 4)
    const col = new Uint8Array(count * 4)
    const e = 0.012
    for (let i = 0; i < count; i++) {
      const [x, y, z] = PLACE[key]()
      const h = hill(x, y, z)
      const k = 0.16 / e
      const nx = x - (hill(x + e, y, z) - h) * k
      const ny = y - (hill(x, y + e, z) - h) * k
      const nz = z - (hill(x, y, z + e) - h) * k
      const light = (nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) / Math.hypot(nx, ny, nz)
      const r = RADIUS + h
      pos.set([x * r, y * r, z * r, 0], i * 4)
      // Red holds height, green holds light. The shader turns both into colour.
      col.set([clamp01((h + 0.62) / 1.45) * 255, clamp01(light * 0.75 + 0.38) * 255, 0, 255], i * 4)
    }
    self.postMessage({ key, count, pos, col }, [pos.buffer, col.buffer])
  }
}
