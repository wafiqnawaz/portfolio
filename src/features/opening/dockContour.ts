import { mix, seg } from './motion'
import gsap from 'gsap'

const flow = gsap.parseEase('power3.inOut')

export interface Surface {
  progress: number
  time: number
  pullX: number
  pullY: number
  trail: number
  height: number
  pitch: number
  offset: number
  hoverY: number
  bulge: number
}

// Both sides run from the upper crown to the lower one. Each chapter
// shares its waist with the next. The close slot stays at the drag anchor.
export function dockContour(s: Surface) {
  // Stretch before widening so the six ripples never bunch up on the orb.
  const rise = flow(seg(s.progress, .16, .86))
  const reach = rise * rise
  const pinch = .085 * Math.sin(Math.PI * seg(s.progress, 0, .26))
  const pull = Math.hypot(s.pullX, s.pullY)
  const half = s.height / 2
  const cap = Math.min(36, half / 2)
  const bow = 5 * Math.sin(Math.PI * rise)

  function side(sign: number) {
    function point(angle: number, width: number, y: number) {
      const a = (sign === 1 ? angle : 180 - angle) * Math.PI / 180
      const dx = Math.cos(a), dy = Math.sin(a)
      const wave = .026 * Math.sin(3 * a + s.time) + .014 * Math.cos(2 * a - .83 * s.time)
      const toward = Math.max(0, dx * s.pullX + dy * s.pullY)
      const tail = Math.max(0, dy * s.trail) * dy * dy
      const r = 30 * (1 + wave - pinch + .07 * pull) + 5.9 * toward ** 2 + tail
      const x = sign * width - bow * (1 - (y / half) ** 2)
      return [mix(dx * r, x, reach), mix(dy * r, y + s.offset, rise)]
    }

    const points = [
      point(-90, 0, -half), point(-75, 22, -half + cap * .22),
      point(-62, 33, -half + cap * .61),
    ]
    for (let i = 0; i <= 24; i++) {
      const y = (i / 12 - 1) * (half - cap)
      const distance = y + s.offset
      const ripple = 1.4 * Math.cos(2 * Math.PI * y / s.pitch)
      const waist = 6 * Math.exp(-((distance / 32) ** 2))
      const swell = s.bulge * Math.exp(-(((distance - s.hoverY) / 27) ** 2))
      points.push(point(-54 + i * 4.5, 34.6 + ripple - waist + swell, y))
    }
    points.push(point(62, 33, half - cap * .61), point(75, 22, half - cap * .22), point(90, 0, half))
    return points
  }

  // Preserve the same continuous cubic topology throughout the morph.
  const points = [...side(1), ...side(-1).slice(1, -1).reverse()]
  const n = points.length
  const span = (p: number[], q: number[]) => Math.hypot(q[0] - p[0], q[1] - p[1])
  let path = 'M' + points[0]
  for (let i = 0; i < n; i++) {
    const a = points[(i + n - 1) % n], b = points[i]
    const c = points[(i + 1) % n], d = points[(i + 2) % n]
    const length = span(b, c)
    const u = length / (3 * (span(a, b) + length))
    const v = length / (3 * (span(c, d) + length))
    path += 'C' + [
      b[0] + (c[0] - a[0]) * u, b[1] + (c[1] - a[1]) * u,
      c[0] - (d[0] - b[0]) * v, c[1] - (d[1] - b[1]) * v, ...c,
    ].map(value => value.toFixed(2)).join(' ')
  }
  return path + 'Z'
}
