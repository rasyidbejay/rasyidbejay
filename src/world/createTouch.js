// Fingers and mouse on the planet: dots part around the pointer, a sideways drag spins it,
// and a tap sends a ripple through the dots.
const WAVES = 3
const SPIN = 3.5 // radians for a drag across the whole screen
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const isControl = (el) => el.closest?.('a, button, input, textarea')
const inHome = (el) => Boolean(el.closest?.('.home'))

export function createTouch(canvas, { signal, onTap, onSpin }) {
  const waves = new Float32Array(WAVES * 4) // x, y, age, strength
  const ages = new Array(WAVES).fill(Infinity)
  let nextWave = 0
  let hold = null
  let moved = false
  let velocity = 0

  const touch = {
    x: 0,
    y: 0,
    hovering: false, // a mouse is over the page
    pressing: false, // a finger is on the page
    spin: 0,
    waves,

    ripple(x, y) {
      waves[nextWave * 4] = x
      waves[nextWave * 4 + 1] = y
      ages[nextWave] = 0
      nextWave = (nextWave + 1) % WAVES
    },

    // ground is 1 near the surface, where a drag only looks around and then springs back
    step(dt, ground) {
      if (hold?.sideways) velocity *= Math.exp(-dt * 14)
      else {
        touch.spin += velocity * dt * (1 - ground)
        velocity *= Math.exp(-dt * (1.8 + ground * 8))
        touch.spin -= touch.spin * (1 - Math.exp(-dt * 4 * ground))
      }
      if (ground > 0.5) touch.spin = clamp(touch.spin, -0.45, 0.45)
      else if (Math.abs(touch.spin) > Math.PI) touch.spin -= Math.sign(touch.spin) * Math.PI * 2
      touch.ground = ground
      for (let i = 0; i < WAVES; i++) {
        ages[i] += dt
        waves[i * 4 + 2] = Math.min(ages[i], 9)
        waves[i * 4 + 3] = ages[i] < 2.6 ? Math.exp(-ages[i] * 1.5) : 0
      }
      return Math.abs(velocity)
    },
    ground: 0,
  }

  const place = (x, y) => {
    touch.x = (x / canvas.clientWidth) * 2 - 1
    touch.y = 1 - (y / canvas.clientHeight) * 2
  }
  const press = (x, y, time) => {
    hold = { x, y, lastX: x, time, sideways: false, decided: false }
    moved = false
  }
  const drag = (x, y, time) => {
    if (!hold) return
    if (!hold.decided && Math.hypot(x - hold.x, y - hold.y) > 7) {
      hold.decided = true
      hold.sideways = Math.abs(x - hold.x) > Math.abs(y - hold.y)
      moved = true
      if (hold.sideways) onSpin()
    }
    if (hold.sideways) {
      const turn = (-(x - hold.lastX) / canvas.clientWidth) * SPIN * (1 - touch.ground * 0.7)
      touch.spin += turn
      velocity = velocity * 0.5 + (turn / Math.max(0.008, (time - hold.time) / 1000)) * 0.5
      velocity = clamp(velocity, -7, 7)
    }
    hold.lastX = x
    hold.time = time
  }
  const release = () => {
    hold = null
    touch.pressing = false
    delete document.documentElement.dataset.spinning
  }

  const on = (name, handler, options) => window.addEventListener(name, handler, { signal, passive: true, ...options })

  on('touchstart', (e) => {
    if (e.touches.length > 1 || !inHome(e.target)) return release()
    const { clientX, clientY } = e.touches[0]
    place(clientX, clientY)
    touch.pressing = true
    press(clientX, clientY, e.timeStamp)
  })
  on('touchmove', (e) => {
    if (!touch.pressing) return
    const { clientX, clientY } = e.touches[0]
    place(clientX, clientY)
    drag(clientX, clientY, e.timeStamp)
  })
  on('touchend', release)
  on('touchcancel', release)

  on('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    place(e.clientX, e.clientY)
    touch.hovering = true
    drag(e.clientX, e.clientY, e.timeStamp)
  })
  on('pointerdown', (e) => {
    // Dragging starts on empty space, so text can still be selected
    if (e.pointerType === 'touch' || e.button !== 0 || !e.target.matches?.('.home, .home-sec')) return
    press(e.clientX, e.clientY, e.timeStamp)
    document.documentElement.dataset.spinning = ''
  })
  on('mousedown', (e) => e.target.matches?.('.home, .home-sec') && e.preventDefault(), { passive: false })
  on('pointerup', (e) => e.pointerType !== 'touch' && release())
  on('blur', release)
  document.documentElement.addEventListener(
    'mouseleave',
    () => {
      touch.hovering = false
    },
    { signal },
  )

  on('click', (e) => {
    if (moved || !inHome(e.target) || isControl(e.target) || window.getSelection()?.toString()) return
    place(e.clientX, e.clientY)
    onTap(touch.x, touch.y)
  })

  return touch
}
