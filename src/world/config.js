// The camera flies once around the planet. Angles are in radians: 0 is the start, 2π is back at the start.
export const RADIUS = 10

// Where each upright panel stands on the planet
export const PANELS = { rbnetwork: 1.15, gist: 1.85, snack: 2.55, muay: 3.25, page: 3.95, code: 4.45 }

// One stop per section, matched by element id: [id, angle, height, tilt in degrees, sideways]
export function flight(small) {
  const back = small ? 0.5 : 0.57 // how far before a panel the camera sits when its text is centred
  const height = small ? 1.75 : 1.7
  const tilt = small ? -31 : -24
  const at = (angle) => [angle - back, height, tilt, 0]
  return [
    ['top', 0, small ? 15 : 7.6, small ? -78 : -66, small ? -5.5 : -4.6],
    ['work', 0.32, 3.3, small ? -46 : -40, 0],
    ['w-rbnetwork', ...at(PANELS.rbnetwork)],
    ['w-gist', ...at(PANELS.gist)],
    ['w-snack', ...at(PANELS.snack)],
    ['w-muay', ...at(PANELS.muay)],
    ['readers', ...at(PANELS.page)],
    ['machines', ...at(PANELS.code + (small ? 0 : 0.1))],
    ['about', 5.15, 3.4, -38, 0],
    ['contact', Math.PI * 2, small ? 15 : 9.5, small ? -78 : -64, -5.5],
  ]
}
