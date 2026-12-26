import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/motion'
import { shapePoints, COUNT } from '../lib/dotShapes'

const COLOURS = {
  dark: ['#ff8a4c', '#ffd2b0', '#78a2ff', '#3f6fe0'],
  light: ['#c4501f', '#8a4a35', '#2f5bc4', '#16307a'],
}

// A cloud of dots that forms a shape, turns slowly, parts around the pointer,
// and flies into the next shape when `shape` changes.
export default function DotShape({ shape, className = '' }) {
  const canvas = useRef(null)
  const change = useRef(null)

  useEffect(() => {
    const el = canvas.current
    const x = el.getContext('2d')
    const still = prefersReducedMotion()
    const now = new Float32Array(COUNT * 3)
    const from = new Float32Array(COUNT * 3)
    const lag = Float32Array.from({ length: COUNT }, () => Math.random() * 0.45)
    for (let i = 0; i < now.length; i++) now[i] = (Math.random() - 0.5) * 3
    let to = null
    let start = 0
    let raf = 0
    let seen = false
    const colour = new Uint8Array(COUNT)
    let dark = true
    const pointer = { x: 1e4, y: 1e4 }

    const readTheme = () => {
      dark = document.documentElement.getAttribute('data-theme') === 'dark'
    }
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      el.width = el.clientWidth * dpr
      el.height = el.clientHeight * dpr
      if (still) draw(1e9)
    }

    const draw = (time) => {
      if (!to) return
      const { width, height } = el
      const scale = Math.min(width, height) * 0.4
      const t = (time - start) / 1500
      const turn = still ? 0.35 : Math.sin(time / 2600) * 0.5
      const cos = Math.cos(turn)
      const sin = Math.sin(turn)
      const dot = Math.max(1.5, scale / 135)
      const reach = scale * 0.3
      x.clearRect(0, 0, width, height)
      for (let c = 0; c < 4; c++) {
        x.fillStyle = COLOURS[dark ? 'dark' : 'light'][c]
        for (let i = 0; i < COUNT; i++) {
          if (colour[i] !== c) continue
          const k = i * 3
          const s = Math.max(0, Math.min(1, (t - lag[i]) / 0.55))
          const e = 1 - (1 - s) ** 3
          const loose = Math.sin(e * Math.PI) * 0.35 * (lag[i] - 0.22) * 4
          for (let a = 0; a < 3; a++) now[k + a] = from[k + a] + (to[k + a] - from[k + a]) * e + loose
          const depth = now[k + 2] * cos - now[k] * sin
          const zoom = 3.4 / (3.4 - depth)
          let px = width / 2 + (now[k] * cos + now[k + 2] * sin) * scale * zoom
          let py = height / 2 - now[k + 1] * scale * zoom
          const dx = px - pointer.x
          const dy = py - pointer.y
          const d = Math.hypot(dx, dy)
          if (d < reach && d > 0) {
            const push = (1 - d / reach) ** 2 * reach * 0.6
            px += (dx / d) * push
            py += (dy / d) * push
          }
          const r = dot * zoom
          x.globalAlpha = Math.max(0.25, Math.min(1, 0.75 + depth * 0.45))
          x.fillRect(px, py, r, r)
        }
      }
    }
    const loop = (time) => {
      draw(time)
      raf = seen ? requestAnimationFrame(loop) : 0
    }

    change.current = (next) => {
      from.set(now)
      to = shapePoints(next)
      // Warm light on the top edge fading to blue, like the planet on the home page
      for (let i = 0; i < COUNT; i++) {
        const height = to[i * 3 + 1] - to[i * 3] * 0.5 + (Math.random() - 0.5) * 1.1
        colour[i] = height > 0.72 ? 0 : height > 0.42 ? 1 : height > -0.35 ? 2 : 3
      }
      start = performance.now()
      if (still) draw(1e9)
    }
    const move = (e) => {
      const r = el.getBoundingClientRect()
      const k = el.width / r.width
      pointer.x = (e.clientX - r.left) * k
      pointer.y = (e.clientY - r.top) * k
    }
    const leave = (e) => {
      if (e.pointerType === 'touch') pointer.x = 1e4
    }

    readTheme()
    const resize = new ResizeObserver(size)
    resize.observe(el)
    const theme = new MutationObserver(() => {
      readTheme()
      if (still) draw(1e9)
    })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    // Only animates while it is on screen
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen && !raf && !still) raf = requestAnimationFrame(loop)
    })
    view.observe(el)
    if (!still) {
      window.addEventListener('pointermove', move, { passive: true })
      window.addEventListener('pointerup', leave, { passive: true })
      window.addEventListener('pointercancel', leave, { passive: true })
    }
    return () => {
      cancelAnimationFrame(raf)
      seen = false
      resize.disconnect()
      theme.disconnect()
      view.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', leave)
      window.removeEventListener('pointercancel', leave)
    }
  }, [])

  useEffect(() => {
    change.current?.(shape)
  }, [shape])

  return <canvas ref={canvas} className={`dot-shape ${className}`} aria-hidden="true" />
}
