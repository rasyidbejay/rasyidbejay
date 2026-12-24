import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'
import { createWorld } from './createWorld'
import { createSound } from './createSound'

const NARROW = '(max-width: 760px)'
const SOUND_KEY = 'rb-sound'
const IMAGES = { rbnetwork: '/rbnetwork.webp', gist: '/gist.webp' }

const savedMute = () => {
  try {
    return localStorage.getItem(SOUND_KEY) === 'off'
  } catch {
    return false
  }
}

// The planet behind the home page, plus its sound button. All page text stays in Home.jsx.
export default function World() {
  const canvas = useRef(null)
  const sound = useRef(null)
  const [small, setSmall] = useState(() => window.matchMedia(NARROW).matches)
  const [restarts, setRestarts] = useState(0)
  const soundButton = useRef(null)
  const [muted, setMuted] = useState(savedMute)
  const [running, setRunning] = useState(false)
  const playing = running && !muted

  useEffect(() => {
    const mq = window.matchMedia(NARROW)
    const onChange = () => setSmall(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const el = canvas.current
    const onLost = (e) => e.preventDefault()
    const onRestored = () => setRestarts((n) => n + 1)
    el.addEventListener('webglcontextlost', onLost)
    el.addEventListener('webglcontextrestored', onRestored)
    const stop = createWorld(el, {
      small,
      still: prefersReducedMotion(),
      images: IMAGES,
      onFrame: (state) => sound.current?.follow(state),
    })
    return () => {
      el.removeEventListener('webglcontextlost', onLost)
      el.removeEventListener('webglcontextrestored', onRestored)
      stop?.()
    }
  }, [small, restarts])

  useEffect(
    () => () => {
      sound.current?.close()
      sound.current = null
    },
    [],
  )

  // Sound is on by default. Browsers usually block it until the visitor clicks, taps or
  // presses a key, so try at once and then again on each of those until it plays.
  useEffect(() => {
    if (muted) return
    const start = () => {
      if (!sound.current) sound.current = createSound(setRunning)
      sound.current?.toggle(true)
    }
    const onGesture = (e) => {
      if (!running && !soundButton.current?.contains(e.target)) start()
    }
    if (!running) start()
    const events = ['pointerup', 'touchend', 'keydown']
    events.forEach((name) => window.addEventListener(name, onGesture))
    return () => events.forEach((name) => window.removeEventListener(name, onGesture))
  }, [muted, running])

  const toggleSound = () => {
    if (!sound.current) sound.current = createSound(setRunning)
    sound.current?.toggle(!playing)
    setMuted(playing)
    try {
      localStorage.setItem(SOUND_KEY, playing ? 'off' : 'on')
    } catch {
      /* storage unavailable */
    }
  }

  const Icon = playing ? VolumeX : Volume2
  return (
    <>
      <canvas ref={canvas} className="world" aria-hidden="true" />
      <button ref={soundButton} type="button" className="world-sound" onClick={toggleSound}>
        <Icon size={16} aria-hidden="true" />
        {playing ? 'Mute' : 'Play sound'}
      </button>
    </>
  )
}
