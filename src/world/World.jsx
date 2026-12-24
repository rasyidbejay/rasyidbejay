import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'
import { createWorld } from './createWorld'
import { createSound } from './createSound'

const NARROW = '(max-width: 760px)'
const IMAGES = { rbnetwork: '/rbnetwork.webp', gist: '/gist.webp' }

// The planet behind the home page, plus its sound button. All page text stays in Home.jsx.
export default function World() {
  const canvas = useRef(null)
  const sound = useRef(null)
  const [small, setSmall] = useState(() => window.matchMedia(NARROW).matches)
  const [restarts, setRestarts] = useState(0)
  const [playing, setPlaying] = useState(false)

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

  const toggleSound = () => {
    if (!sound.current) sound.current = createSound()
    if (!sound.current) return
    sound.current.toggle(!playing)
    setPlaying(!playing)
  }

  const Icon = playing ? VolumeX : Volume2
  return (
    <>
      <canvas ref={canvas} className="world" aria-hidden="true" />
      <button type="button" className="world-sound" onClick={toggleSound}>
        <Icon size={16} aria-hidden="true" />
        {playing ? 'Mute' : 'Play sound'}
      </button>
    </>
  )
}
