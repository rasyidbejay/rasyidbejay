// All sound is made in the browser, so there are no audio files to download.
const NOTES = [146.83, 220, 293.66, 329.63, 440, 369.99, 493.88, 440, 587.33]

const TAP_NOTES = [293.66, 369.99, 440, 587.33, 739.99]

// onChange receives true once the browser lets sound through, false when it stops.
export function createSound(onChange) {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  const ctx = new Ctx()
  ctx.onstatechange = () => onChange(ctx.state === 'running')
  let on = false
  let chapter = -1
  let timer

  const gain = (value) => {
    const g = ctx.createGain()
    g.gain.value = value
    return g
  }
  const filter = (type, frequency, q = 1) => {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    f.Q.value = q
    return f
  }

  const master = gain(0)
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -12
  master.connect(limiter).connect(ctx.destination)

  const hiss = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const samples = hiss.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const hissSource = () => {
    const s = ctx.createBufferSource()
    s.buffer = hiss
    s.loop = true
    s.start(0, Math.random() * 3)
    return s
  }

  // The deep hum of the planet
  const humTone = filter('lowpass', 260)
  humTone.connect(gain(0.16)).connect(master)
  for (const [frequency, detune, type, level] of [
    [73.42, -4, 'sawtooth', 0.35],
    [73.42, 5, 'sawtooth', 0.35],
    [110, 3, 'triangle', 0.5],
    [146.83, -3, 'sine', 0.4],
  ]) {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = frequency
    o.detune.value = detune
    o.connect(gain(level)).connect(humTone)
    o.start()
  }

  // Wind that rises with scroll speed
  const wind = gain(0.01)
  const windTone = filter('bandpass', 300, 0.8)
  hissSource().connect(windTone).connect(wind).connect(master)

  // Fine sand while dots gather into an image
  const sand = gain(0)
  const sandTone = filter('bandpass', 3200, 3)
  const flutter = gain(0.5)
  const flutterRate = ctx.createOscillator()
  flutterRate.type = 'square'
  flutterRate.frequency.value = 23
  flutterRate.connect(gain(0.5)).connect(flutter.gain)
  flutterRate.start()
  hissSource().connect(sandTone).connect(flutter).connect(sand).connect(master)

  // Echo for the chimes
  const chimes = gain(1)
  const echo = ctx.createDelay(1)
  const feedback = gain(0.42)
  echo.delayTime.value = 0.37
  chimes.connect(master)
  chimes.connect(echo)
  echo.connect(feedback).connect(echo)
  feedback.connect(master)

  const chime = (note, volume = 1) => {
    const t = ctx.currentTime
    for (const [ratio, level] of [
      [1, 0.13],
      [2.01, 0.05],
      [3.02, 0.02],
    ]) {
      const o = ctx.createOscillator()
      const g = gain(0)
      o.frequency.value = note * ratio
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(level * volume, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 / ratio)
      o.connect(g).connect(chimes)
      o.start(t)
      o.stop(t + 2.5)
    }
  }

  const onVisibility = () => {
    if (document.hidden) ctx.suspend()
    else if (on) ctx.resume()
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    // Browsers may hold the sound back until this is called from a click, tap or key press
    toggle(next) {
      on = next
      clearTimeout(timer)
      if (on) ctx.resume()
      else timer = setTimeout(() => ctx.suspend(), 1800)
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.35)
    },
    follow({ speed, height, forming, chapter: now }) {
      const moved = now !== chapter
      chapter = now
      if (!on) return
      const glide = (param, value, smooth = 0.12) => param.setTargetAtTime(value, ctx.currentTime, smooth)
      glide(wind.gain, 0.012 + speed * 0.42)
      glide(windTone.frequency, 280 + speed * 1500)
      glide(humTone.frequency, 170 + Math.max(0, 9 - height) * 38 + speed * 300, 0.4)
      glide(sand.gain, forming * Math.min(1, 0.08 + speed * 3) * 0.3)
      glide(sandTone.frequency, 2400 + forming * 2600)
      if (moved) chime(NOTES[now % NOTES.length])
    },
    // A soft note for a tap, higher towards the right of the screen (x runs from -1 to 1)
    tap(x) {
      if (on) chime(TAP_NOTES[Math.min(4, Math.floor(((x + 1) / 2) * 5))], 0.6)
    },
    close() {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      ctx.onstatechange = null
      ctx.close()
    },
  }
}
