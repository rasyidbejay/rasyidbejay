// Points for the dot cloud on Services, one shape per service id. x and y run from about -1 to 1.
export const COUNT = 5400
const S = 240
const rnd = Math.random

const DRAW = {
  // A magnifying glass over lines of text
  'seo-geo'(x) {
    x.lineWidth = 17
    x.beginPath()
    x.arc(102, 102, 72, 0, Math.PI * 2)
    x.stroke()
    x.lineWidth = 27
    x.beginPath()
    x.moveTo(161, 161)
    x.lineTo(216, 216)
    x.stroke()
    x.fillRect(66, 72, 48, 11)
    x.fillRect(66, 97, 74, 11)
    x.fillRect(66, 122, 60, 11)
  },
  // A page made of blocks, with one being dropped in
  wordpress(x) {
    x.lineWidth = 8
    x.strokeRect(18, 18, 204, 204)
    x.fillRect(38, 38, 120, 20)
    x.fillRect(38, 74, 78, 76)
    x.strokeRect(134, 78, 64, 68)
    x.fillRect(161, 94, 10, 36)
    x.fillRect(148, 107, 36, 10)
    x.fillRect(38, 170, 164, 10)
    x.fillRect(38, 190, 118, 10)
  },
  // A shopping bag
  shopify(x) {
    x.beginPath()
    x.moveTo(44, 82)
    x.lineTo(196, 82)
    x.lineTo(212, 224)
    x.lineTo(28, 224)
    x.closePath()
    x.fill()
    x.lineWidth = 13
    x.beginPath()
    x.moveTo(84, 82)
    x.bezierCurveTo(84, 8, 156, 8, 156, 82)
    x.stroke()
    x.globalCompositeOperation = 'destination-out'
    x.lineWidth = 11
    x.beginPath()
    x.arc(120, 108, 36, 0.15, Math.PI - 0.15)
    x.stroke()
  },
  // </>
  'custom-build'(x) {
    x.lineWidth = 23
    x.beginPath()
    x.moveTo(72, 62)
    x.lineTo(17, 120)
    x.lineTo(72, 178)
    x.moveTo(168, 62)
    x.lineTo(223, 120)
    x.lineTo(168, 178)
    x.moveTo(140, 38)
    x.lineTo(100, 202)
    x.stroke()
  },
}

function fromDrawing(draw) {
  const c = document.createElement('canvas')
  c.width = c.height = S
  const x = c.getContext('2d', { willReadFrequently: true })
  x.lineCap = x.lineJoin = 'round'
  draw(x)
  const { data } = x.getImageData(0, 0, S, S)
  const ink = []
  for (let i = 0; i < S * S; i++) if (data[i * 4 + 3] > 128) ink.push(i)
  return () => {
    const i = ink[(rnd() * ink.length) | 0]
    return [(((i % S) + rnd()) / S) * 2 - 1, 1 - ((((i / S) | 0) + rnd()) / S) * 2, (rnd() - 0.5) * 0.3]
  }
}

// A small planet with a ring
function planet() {
  if (rnd() < 0.32) {
    const a = rnd() * Math.PI * 2
    const r = 0.9 + rnd() * 0.22
    const flat = Math.sin(a) * r
    return [Math.cos(a) * r, flat * 0.3 + Math.cos(a) * 0.3, flat * 0.95]
  }
  const y = rnd() * 2 - 1
  const a = rnd() * Math.PI * 2
  const q = Math.sqrt(1 - y * y)
  return [Math.cos(a) * q * 0.64, y * 0.64, Math.sin(a) * q * 0.64]
}

export function shapePoints(id) {
  const next = id === 'immersive' ? planet : fromDrawing(DRAW[id])
  const out = new Float32Array(COUNT * 3)
  for (let i = 0; i < COUNT; i++) out.set(next(), i * 3)
  return out
}
