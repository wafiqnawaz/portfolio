// Adapted from David Haz, React Bits DepthCarousel-TS-CSS, c3acc40d.
// MIT + Commons Clause, see public/REACT-BITS-LICENSE.txt
import { RECORDS_SCROLL_CONFIG as config } from '../../config/briefing'
import { ARCHIVE_FILES } from '../../config/content'
import remi from '../../assets/work/0.webp'
import linux from '../../assets/work/1.webp'
import labs from '../../assets/work/2.webp'
export const art: Partial<Record<(typeof ARCHIVE_FILES)[number]['id'], string>> = {
  remi,
  'linux-systems': linux,
  nayaklabs: labs,
}

export function cursor(p: number) {
  const centers = config.recordHoldCenters
  let pos = 0
  for (let i = 1; i < centers.length; i++) {
    const t = Math.max(0, Math.min(1, (p - (centers[i] + centers[i - 1]) / 2 + 0.06) / 0.12))
    pos += t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3
  }
  return pos
}
export function layout(el: HTMLElement, i: number, pos: number) {
  const d = i - pos,
    back = Math.abs(d),
    tilt = Math.min(back, 1)
  const tz = -config.depthStepPx * back
  // Let the previous print exit camera-left. Keep the next two edges in view.
  const tx = config.lateralStepPx * d + Math.sign(d) * tilt * window.innerWidth * 0.1
  const ry = config.recedingRotateYDeg * Math.sign(d) * tilt
  const opacity = d < 0 ? Math.max(0, 1 + d) : Math.max(0.4, 1 - tilt * 0.32 - back * 0.08)
  el.style.transform = `translate(-50%, -50%) translateX(${tx}px) translateZ(${tz}px) rotateY(${ry}deg) scale(${1 - 0.1 * tilt})`
  el.style.opacity = String(back > 2.5 ? 0 : opacity)
  el.style.zIndex = String(Math.round(2000 - back * 20))
  el.style.setProperty('--flash', String(tilt * (1 - tilt) * 0.55))
}
