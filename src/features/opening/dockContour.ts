import { mix, seg } from './motion'
import gsap from 'gsap'

const flow = gsap.parseEase('power3.inOut')
const smooth = gsap.parseEase('sine.inOut')

export interface Surface {
  progress: number
  formationMs: number
  press: number
  height: number
  hoverY: number
  bulge: number
}

// The four elliptical arcs meet the walls with vertical tangents. In the
// absence of interaction the walls are literal straight SVG line segments.
export function dockContour(s: Surface) {
  const ms = s.formationMs
  const bead = smooth(seg(ms, 0, 180))
  const grow = smooth(seg(ms, 180, 420))
  const settle = smooth(seg(ms, 420, 650))
  const tension = grow - settle
  const radius = 2 + 5 * bead + 18 * grow
  const extend = flow(seg(s.progress, .13, .87))
  const pinch = Math.sin(Math.PI * seg(s.progress, 0, .26))
  const pull = 4 * extend * (1 - extend)
  const w = mix(radius - 1.5 * tension - 2 * pinch - s.press, 31, extend)
  const rx = w - 3 * extend
  const ry = mix(radius + 1.8 * tension - 2 * pinch - s.press, 28, extend)
  const top = mix(-ry, -25, extend)
  const bottom = mix(ry, s.height - 25, extend)
  const a = top + ry, b = bottom - ry
  const arc = (x: number, y: number) => `A${rx} ${ry} 0 0 1 ${x} ${y}`

  function wall(sign: number) {
    const start = sign > 0 ? a : b
    const end = sign > 0 ? b : a
    const x = sign * w
    if (!pull && !s.bulge) return `L${x} ${end}`
    // Both halves of a swell have zero slope at the peak and shoulders.
    const y = mix((a + b) / 2, Math.max(a, Math.min(b, s.hoverY)), extend * (1 - pull))
    const spread = mix((b - a) / 2, 36, extend * (1 - pull))
    const near = y - sign * Math.min(spread, Math.abs(y - start))
    const far = y + sign * Math.min(spread, Math.abs(y - end))
    const peak = x + sign * (s.bulge * extend - 4 * pull)
    const m = (near + y) / 2, n = (far + y) / 2
    return `L${x} ${near}C${x} ${m} ${peak} ${m} ${peak} ${y}C${peak} ${n} ${x} ${n} ${x} ${far}L${x} ${end}`
  }

  return `M${w - rx} ${top}${arc(w, a)}${wall(1)}${arc(w - rx, bottom)}H${rx - w}${arc(-w, b)}${wall(-1)}${arc(rx - w, top)}Z`
}
