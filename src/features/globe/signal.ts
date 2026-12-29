import { CAMERA_CONFIG, GLOBE_VISUAL_CONFIG, INDIA_HANDOFF_COORDS, SUBJECT_SCROLL_CONFIG } from '../../config/briefing'
import { mix, seg } from '../opening/motion'
import { EARTH_POINT_COUNT, getEarthPoints } from './earthData.generated'
import { computeCameraDistance, llToVec3, rotatePointForCenter } from './globeMath'

export function smooth(t: number) {
  return t * t * (3 - 2 * t)
}

// ReMi's red registration point is at (65.6%, 14%) of the 1.6:1 print.
export function workFocus(w: number, h: number, work: number) {
  const width = Math.min(w * 0.7, h * 1.15)
  const approach = smooth(seg(work, 0.098, 0.159))
  return {
    x: mix(w * 0.55, w * 0.55 + width * 0.156, approach),
    y: mix(h * 0.47, h * 0.47 - width * 0.36 / 1.6, approach),
    width,
    approach,
  }
}

// Project the image plane and its point samples with one magnification.
// Anchor the near shot on the eyes instead of the centre of the cutout.
export function portraitFrame(bounds: DOMRect, w: number, h: number, p: number) {
  const near = 1 - smooth(seg(p, 0.685, 0.895))
  const scale = 1 + near * mix(0.155, 0.22, smooth(seg(p, 0.32, 0.625)))
  const width = bounds.width * scale
  const height = bounds.height * scale
  return {
    scale, width, height,
    x: mix(bounds.left, w * 0.5 - width * 0.402, near),
    y: mix(bounds.top, Math.max(h - height, h * 0.035, h * 0.308 - height * 0.22), near),
  }
}

export type PortraitFrame = ReturnType<typeof portraitFrame>
export type WorkFocus = ReturnType<typeof workFocus>

// Systematic stratified sampling of a weighted raster. Each horizontal
// stratum gets its share of the total mass, including fine alpha edges.
function samplePortrait(image: HTMLImageElement) {
  const sample = document.createElement('canvas')
  const w = (sample.width = image.naturalWidth / 2)
  const h = (sample.height = image.naturalHeight / 2)
  const ctx = sample.getContext('2d')!
  ctx.drawImage(image, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)
  const lum = new Float32Array(w * h)
  const weights = new Float32Array(w * h)
  let mass = 0
  for (let i = 0; i < lum.length; i++) {
    const j = 4 * i
    const l = lum[i] = (0.213 * data[j] + 0.715 * data[j + 1] + 0.072 * data[j + 2]) / 255
    const edge = Math.abs(l - (lum[i - 2] ?? l)) + Math.abs(l - (lum[i - 2 * w] ?? l))
    const facialDetail = i < w * h * 0.382 ? 2.05 : 1
    mass += weights[i] = data[j + 3] / 255 * facialDetail * (0.68 + 0.32 * (1 - l) + 2.4 * edge)
  }

  // Allocate a whole number of samples per strip without rounding away
  // stray hairs. Varying pitch in both axes prevents repeated diagonal bands.
  const samples: { x: number; y: number; tone: number }[] = []
  let cumulative = 0
  const cols = new Float64Array(w)
  for (let y = 0; y < h;) {
    const end = Math.min(h, y + (y < h * 0.382 ? 2 : 4))
    let row = 0
    for (let x = 0; x < w; x++) {
      for (let j = y; j < end; j++) row += weights[j * w + x]
      cols[x] = row
    }
    cumulative += row
    const n = Math.round(cumulative * EARTH_POINT_COUNT / mass) - samples.length
    let x = 0
    for (let k = 0; k < n; k++) {
      const id = samples.length
      const rank = (k + 0.29 + 0.42 * ((id * 0.618034) % 1)) * row / n
      while (cols[x] < rank) x++
      const left = x ? cols[x - 1] : 0
      const fraction = (rank - left) / (cols[x] - left)
      let offset = ((id * 0.754877666) % 1) * (cols[x] - left)
      let j = y
      while (j + 1 < end && offset >= weights[j * w + x]) offset -= weights[j++ * w + x]
      samples.push({ x: (x + fraction) / w, y: (j + 0.5) / h, tone: lum[j * w + x] })
    }
    y = end
  }
  return samples
}

// Pair nearby latitudes, then match left-to-right within each band. The
// ordering and delay never change on resize, context loss or reversal.
export function createSignal(image: HTMLImageElement) {
  const targets = samplePortrait(image)
  const { positions, isCoast, count } = getEarthPoints(false)
  const source = Array.from({ length: count }, (_, id) => {
    const i = id * 3
    const [x, y, z] = rotatePointForCenter(positions[i], positions[i + 1], positions[i + 2],
      CAMERA_CONFIG.finalLonDeg, SUBJECT_SCROLL_CONFIG.tightLatDeg)
    return { id, x, y: -y, z }
  })
  source.sort((a, b) => a.y - b.y)
  // x, y, luminance, delay from India, ring coordinates and path curvature
  const india = llToVec3(INDIA_HANDOFF_COORDS.lon, INDIA_HANDOFF_COORDS.lat)
  const [ix, iy, iz] = rotatePointForCenter(...india, CAMERA_CONFIG.finalLonDeg, SUBJECT_SCROLL_CONFIG.tightLatDeg)
  const paths = new Float32Array(count * 7)
  for (let start = 0; start < count; start += 128) {
    const band = source.slice(start, start + 128).sort((a, b) => a.x - b.x)
    const row = targets.slice(start, start + 128).sort((a, b) => a.x - b.x)
    band.forEach((s, j) => {
      const t = row[j]
      // Loosen individual points at the crown without stretching the face.
      const hair = 1 - smooth(seg(t.y, 0.31, 0.46))
      const angle = t.y * 2 * Math.PI + t.x * Math.PI + hair * s.z * 2.8
      const radius = 0.77 + 0.23 * Math.sin(t.x * 24 + t.y * 8)
      const delay = Math.sqrt((s.x - ix) ** 2 + (s.y + iy) ** 2 + (iz - s.z) ** 2) / 2
      paths.set([t.x, t.y, t.tone, delay, radius * Math.cos(angle), radius * Math.sin(angle),
        Math.sin(t.y * 6.28 + s.x * 1.8)], s.id * 7)
    })
  }

  // One reusable vec4 per original land vertex. Cache perspective or
  // orthographic departures only when the viewport or renderer changes.
  const from = new Float32Array(count * 4)
  const points = new Float32Array(count * 4)
  let layout = ''
  function project(w: number, h: number, ortho: boolean) {
    const key = w + '/' + h + '/' + ortho
    if (key === layout) return
    layout = key
    const { distance, radiusPx } = computeCameraDistance(w, h, SUBJECT_SCROLL_CONFIG.tightDiameterFraction)
    const focal = h / (2 * Math.tan(CAMERA_CONFIG.fovDeg * Math.PI / 360))
    for (const { id, x, y, z } of source) {
      const k = id * 4
      const scale = ortho ? radiusPx : focal / (distance - z)
      const face = Math.max(0, ortho ? z : (distance * z - 1) / Math.sqrt(distance ** 2 + 1 - 2 * distance * z))
      const coast = isCoast[id]
      from[k] = w / 2 + x * scale
      from[k + 1] = h / 2 + y * scale
      from[k + 2] = (GLOBE_VISUAL_CONFIG.desktopDotSizePx + coast * GLOBE_VISUAL_CONFIG.coastSizeBoostPx)
        * mix(0.84, 1.05, smooth(seg(face, 0, 0.9)))
      from[k + 3] = smooth(seg(face, 0.015, 0.14)) * (coast ? 0.46 + 0.54 * face ** 0.52 : 0.24 + 0.6 * face ** 0.72)
    }
  }

  return (w: number, h: number, ortho: boolean, frame: PortraitFrame, p: number, work: number, focus: WorkFocus) => {
    project(w, h, ortho)
    const pitch = Math.min(8.2, frame.width / 100)
    const focusRadius = h * (0.081 + 0.42 * focus.approach)
    for (let i = 0, k = 0; i < paths.length; i += 7, k += 4) {
      const u = paths[i], v = paths[i + 1], tone = paths[i + 2]
      const tx = frame.x + u * frame.width, ty = frame.y + v * frame.height
      const weight = 1 - Math.min(1, tone * 1.12)
      let x = tx, y = ty
      let size = pitch * (0.27 + 0.67 * weight)
      let alpha = 0.35 + 0.62 * weight
      if (work === 0) {
        const delay = paths[i + 3]
        const t = smooth(seg(p - delay * 0.125, 0.245, 0.473))
        const bend = 4 * t * (1 - t)
        // A short compression front follows the outward India wave.
        const crest = Math.max(0, 1 - Math.abs((p - 0.275 - delay * 0.125) / 0.03))
        const dx = tx - from[k], dy = ty - from[k + 1]
        const curve = (0.17 + 0.16 * paths[i + 6]) * bend
        x = mix(from[k], tx, t) - curve * dy + bend * h * 0.068 * paths[i + 6]
        y = mix(from[k + 1], ty, t) + curve * dx - bend * h * 0.046
        size = mix(from[k + 2], size, t) + 0.95 * bend + 1.35 * crest
        alpha = mix(from[k + 3], alpha, smooth(seg(t, 0, 0.83)))
      } else {
        const stagger = 0.018 * (1 - Math.max(v, 0.4)) + 0.004 * paths[i + 4] * smooth(seg(v, 0.32, 0.49))
        const t = smooth(seg(work - stagger, 0.048, 0.087))
        const bend = 4 * t * (1 - t)
        x = mix(tx, focus.x + focusRadius * paths[i + 4], t) - (ty - focus.y) * bend * 0.32
          + h * 0.054 * bend * paths[i + 5]
        y = mix(ty, focus.y + focusRadius * paths[i + 5], t) + (tx - focus.x) * bend * 0.42
          - h * 0.044 * bend * paths[i + 4]
        size = mix(size, 2.25, t)
        alpha *= 1 - 0.64 * t
      }
      points[k] = x
      points[k + 1] = y
      points[k + 2] = size
      points[k + 3] = alpha
    }
    return points
  }
}
