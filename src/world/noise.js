// Small seeded gradient-free value noise. Same seed, same hills on every visit.
const P = new Uint8Array(512)
for (let i = 0; i < 256; i++) P[i] = i
let seed = 7
const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
for (let i = 255; i; i--) {
  const j = (next() * (i + 1)) | 0
  ;[P[i], P[j]] = [P[j], P[i]]
}
for (let i = 0; i < 256; i++) P[i + 256] = P[i]

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const lerp = (a, b, t) => a + (b - a) * t

export function noise(x, y, z) {
  const X = Math.floor(x)
  const Y = Math.floor(y)
  const Z = Math.floor(z)
  const u = fade(x - X)
  const v = fade(y - Y)
  const w = fade(z - Z)
  const h = (a, b, c) => P[P[P[(X + a) & 255] + ((Y + b) & 255)] + ((Z + c) & 255)] / 127.5 - 1
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v),
    w,
  )
}

export const smoothstep = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Roughly bell-shaped random number around 0
export const spread = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 0.9
