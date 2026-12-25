import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Rotate3d, Volume2, VolumeX } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'
import { createWorld } from './createWorld'
import { createSound } from './createSound'

const NARROW = '(max-width: 760px)'
const SOUND_KEY = 'rb-sound'
const IMAGES = {
  rbnetwork: '/rbnetwork.webp',
  gist: '/gist.webp',
  snack: '/snack-loft.webp',
  muay: '/muay-gear.webp',
}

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
  const navigate = useNavigate()
  const open = useRef(null)
  const [hint, setHint] = useState(() => !prefersReducedMotion())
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
    open.current = (id) => navigate(`/projects/${id}`)
  }, [navigate])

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
      onFrame: (state) => {
        sound.current?.follow(state)
        if (state.chapter > 0) setHint(false)
      },
      onOpen: (id) => open.current(id),
      onTap: (x) => sound.current?.tap(x),
      onSpin: () => setHint(false),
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
      <div className="world-bar">
        <p className={`world-hint ${hint ? '' : 'is-done'}`} aria-hidden="true">
          <Rotate3d size={18} />
          Drag to spin
        </p>
        <button
          ref={soundButton}
          type="button"
          className="world-sound"
          onClick={toggleSound}
          aria-label={playing ? 'Mute' : 'Play sound'}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{playing ? 'Mute' : 'Play sound'}</span>
        </button>
      </div>
    </>
  )
}
