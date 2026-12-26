// The camera flies once around the planet. Angles are in radians: 0 is the start, 2π is back at the start.
export const RADIUS = 10

// Where each upright panel stands on the planet
export const PANELS = { code: 1.15, wordpress: 1.75, shopify: 2.35, rbnetwork: 2.95, gist: 3.55, snack: 4.15, muay: 4.75 }

// One stop per section, matched by element id: [id, angle, height, tilt in degrees, sideways]
export function flight(small) {
  const back = small ? 0.5 : 0.57 // how far before a panel the camera sits when its text is centred
  const height = small ? 1.75 : 1.7
  const tilt = small ? -31 : -24
  const at = (angle) => [angle - back, height, tilt, 0]
  return [
    ['top', 0, small ? 15 : 7.6, small ? -78 : -66, small ? -5.5 : -4.6],
    ['services', 0.3, 3.3, small ? -46 : -40, 0],
    ['w-seo-geo', ...at(PANELS.code + (small ? 0 : 0.1))],
    ['w-wordpress', ...at(PANELS.wordpress)],
    ['w-shopify', ...at(PANELS.shopify)],
    ['w-custom-build', ...at(PANELS.rbnetwork)],
    ['w-gist', ...at(PANELS.gist)],
    ['w-immersive', ...at(PANELS.snack)],
    ['w-muay', ...at(PANELS.muay)],
    ['about', 5.3, 3.4, -38, 0],
    ['contact', Math.PI * 2, small ? 15 : 9.5, small ? -78 : -64, -5.5],
  ]
}

// The scroll position where a section's text is in place: at the bottom on phones, centred elsewhere
export function restingScroll(el, small) {
  const r = el.getBoundingClientRect()
  const spare = r.height - window.innerHeight
  return r.top + window.scrollY + (small ? spare : spare / 2)
}
