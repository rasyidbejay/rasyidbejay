// Pictures for services that have no project on the home page yet. They show the kind of screen
// the work happens in, with no real brand or client.
const W = 1440
const H = 900
const INK = '#e9ecef'
const DIM = '#3a4149'
const LINE = '#262b31'
const FACE = '#14171b'
const WARM = '#ff8a4c'
const COOL = '#78a2ff'

function card(draw) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d', { willReadFrequently: true })
  const box = (colour, left, top, width, height, r = 8) => {
    x.fillStyle = colour
    x.beginPath()
    x.roundRect(left, top, width, height, r)
    x.fill()
  }
  const text = (value, left, top, size, colour = INK, weight = 600) => {
    x.fillStyle = colour
    x.font = `${weight} ${size}px Geist, system-ui, sans-serif`
    x.fillText(value, left, top)
  }
  box(FACE, 0, 0, W, H, 0)
  draw(x, box, text)
  return c
}

// A page being built from blocks
export const drawBlocks = () =>
  card((x, box, text) => {
    box('#1b1f24', 0, 0, W, 84, 0)
    box(COOL, 28, 22, 40, 40)
    text('+', 37, 53, 36, FACE)
    text('Home page', 640, 53, 26)
    box(COOL, 1256, 18, 156, 48)
    text('Publish', 1288, 51, 25, FACE)

    box('#1b1f24', 0, 84, 300, H, 0)
    text('Blocks', 32, 142, 27)
    ;['Heading', 'Text', 'Image', 'Button', 'Gallery', 'Form'].forEach((name, i) => {
      const left = 32 + (i % 2) * 122
      const top = 172 + ((i / 2) | 0) * 128
      box('#262b31', left, top, 112, 116)
      box(i === 2 ? WARM : INK, left + 40, top + 26, 32, 32, 6)
      text(name, left + 14, top + 92, 20, INK, 500)
    })

    text('Edit this yourself.', 380, 226, 84)
    box(DIM, 380, 274, 720, 16)
    box(DIM, 380, 304, 590, 16)

    const sky = x.createLinearGradient(380, 370, 860, 760)
    sky.addColorStop(0, '#e58a60')
    sky.addColorStop(1, '#6b3b57')
    box(sky, 380, 372, 480, 380, 12)
    x.fillStyle = '#2b2130'
    x.beginPath()
    x.moveTo(380, 740)
    x.lineTo(530, 560)
    x.lineTo(640, 670)
    x.lineTo(720, 600)
    x.lineTo(860, 752)
    x.lineTo(380, 752)
    x.fill()
    box('#ffe0b8', 730, 420, 66, 66, 33)
    x.strokeStyle = COOL
    x.lineWidth = 6
    x.strokeRect(368, 360, 504, 404)

    box('#1f242a', 910, 372, 450, 380, 12)
    text('Second block', 946, 446, 42)
    box(DIM, 946, 482, 370, 14)
    box(DIM, 946, 510, 330, 14)
    box(DIM, 946, 538, 250, 14)
    box(WARM, 946, 660, 170, 56, 28)
    text('Button', 988, 697, 25, FACE)
    box(LINE, 380, 800, 980, 60, 12)
  })

// A product page
export const drawShop = () =>
  card((x, box, text) => {
    text('Your shop', 48, 62, 32)
    text('New', 1050, 60, 25, INK, 500)
    text('All', 1140, 60, 25, INK, 500)
    text('Bag 1', 1318, 60, 25, WARM)
    box(LINE, 0, 94, W, 2, 0)

    box('#e6ddd2', 48, 136, 700, 716, 18)
    // The product: a plain tote bag
    x.strokeStyle = '#8f3f1f'
    x.lineWidth = 22
    x.beginPath()
    x.moveTo(308, 400)
    x.bezierCurveTo(308, 170, 488, 170, 488, 400)
    x.stroke()
    const cloth = x.createLinearGradient(200, 380, 600, 780)
    cloth.addColorStop(0, '#e8834f')
    cloth.addColorStop(1, '#a8431c')
    x.fillStyle = cloth
    x.beginPath()
    x.moveTo(216, 382)
    x.lineTo(580, 382)
    x.lineTo(612, 786)
    x.lineTo(184, 786)
    x.fill()
    x.strokeStyle = '#ffd9c2'
    x.lineWidth = 4
    x.setLineDash([14, 12])
    x.beginPath()
    x.moveTo(214, 412)
    x.lineTo(584, 412)
    x.stroke()
    x.setLineDash([])

    text('Everyday tote', 808, 226, 76)
    box(DIM, 808, 270, 540, 15)
    box(DIM, 808, 300, 450, 15)
    text('Colour', 808, 392, 26, INK, 500)
    ;['#c9582b', '#2f5a4a', '#22314f', '#d8c8a8'].forEach((colour, i) => {
      if (i === 0) box(INK, 802, 416, 72, 72, 36)
      if (i === 0) box(FACE, 807, 421, 62, 62, 31)
      box(colour, 812 + i * 88, 426, 52, 52, 26)
    })
    text('Size', 808, 556, 26, INK, 500)
    ;['S', 'M', 'L'].forEach((size, i) => {
      box(i === 1 ? INK : '#262b31', 808 + i * 112, 580, 98, 66, 12)
      text(size, 844 + i * 112, 624, 30, i === 1 ? FACE : INK)
    })
    box(WARM, 808, 712, 544, 96, 48)
    text('Add to bag', 996, 774, 38, FACE)
  })
