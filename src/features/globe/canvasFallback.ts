import { CAMERA_CONFIG, GLOBE_VISUAL_CONFIG, INDIA_HANDOFF_COORDS, PALETTE } from '../../config/briefing'
import { getEarthPoints } from './earthData.generated'
import {
  computeCameraDistance,
  llToVec3,
  projectGeoToOrthoScreen,
  rotatePointForCenter,
} from './globeMath'
import type { GlobeController, GlobeState } from './globeScene'

/**
 * Zero-WebGL 2D canvas fallback with full aperture-inversion & India anchor parity.
 * Uses #020304 (Deep Space Black) and #EEF4F8 (Snow White).
 */
export function createCanvasFallbackGlobe(
  container: HTMLElement,
  options: {
    onFrame?: (state: Readonly<GlobeState>) => void
  } = {},
): GlobeController {
  let width = Math.max(container.clientWidth || window.innerWidth, 1)
  let height = Math.max(container.clientHeight || window.innerHeight, 1)
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.display = 'block'
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  container.appendChild(canvas)
  const ctx = canvas.getContext('2d')

  const state: GlobeState = {
    lonDeg: CAMERA_CONFIG.initialLonDeg,
    latDeg: CAMERA_CONFIG.initialLatDeg,
    diameterFraction: CAMERA_CONFIG.revealDiameterFraction,
    reveal: 0,
    driftEnabled: false,
    radiusPx: 0,
    offsetXFraction: 0,
    opacity: 1,
    aperture: { left: 0, top: 0, right: 0, bottom: 0, active: false },
    indiaScreen: { x: 0, y: 0, facing: 1, visible: false },
  }

  let frameSync = options.onFrame ?? null
  let rafId = 0
  let disposed = false
  let driftStart = 0
  let hidden = typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, CAMERA_CONFIG.maxDpr)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    if (ctx) ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  }

  sizeCanvas()

  function drawGlobePass(lonDeg: number, latDeg: number, colorHex: string, rev: number, op: number, isInverted: boolean) {
    if (!ctx) return
    const cx = width / 2 + state.offsetXFraction * width
    const cy = height / 2
    const r = state.radiusPx

    ctx.save()
    const gratBoost = (state.gridOpacity ?? 1) * (isInverted ? 1.25 : 1)
    ctx.lineWidth = 0.8
    const step = GLOBE_VISUAL_CONFIG.graticuleStepDeg
    const rgb = isInverted ? '2,3,4' : '238,244,248'

    for (let lat = -75; lat <= 75; lat += step) {
      ctx.beginPath()
      const baseAlpha = lat === 0 ? GLOBE_VISUAL_CONFIG.equatorOpacity : GLOBE_VISUAL_CONFIG.graticuleOpacity
      ctx.strokeStyle = `rgba(${rgb},${Math.min(0.55, baseAlpha * rev * op * gratBoost)})`
      let pen = false
      for (let lon = -180; lon <= 180; lon += 4) {
        const v = llToVec3(lon, lat)
        const [rx, ry, rz] = rotatePointForCenter(v[0], v[1], v[2], lonDeg, latDeg)
        if (rz > 0) {
          const sx = cx + rx * r
          const sy = cy - ry * r
          if (pen) ctx.lineTo(sx, sy)
          else { ctx.moveTo(sx, sy); pen = true }
        } else pen = false
      }
      ctx.stroke()
    }

    for (let lon = -180; lon < 180; lon += step) {
      ctx.beginPath()
      ctx.strokeStyle = `rgba(${rgb},${Math.min(0.45, GLOBE_VISUAL_CONFIG.graticuleOpacity * rev * op * gratBoost)})`
      let pen = false
      for (let lat = -84; lat <= 84; lat += 4) {
        const v = llToVec3(lon, lat)
        const [rx, ry, rz] = rotatePointForCenter(v[0], v[1], v[2], lonDeg, latDeg)
        if (rz > 0) {
          const sx = cx + rx * r
          const sy = cy - ry * r
          if (pen) ctx.lineTo(sx, sy)
          else { ctx.moveTo(sx, sy); pen = true }
        } else pen = false
      }
      ctx.stroke()
    }

    // The moving signal is drawn once after both geographic passes.
    if (state.signal) {
      ctx.restore()
      return
    }
    const data = getEarthPoints(width < 768)
    const baseR = (width < 768 ? GLOBE_VISUAL_CONFIG.mobileDotSizePx : GLOBE_VISUAL_CONFIG.desktopDotSizePx) * 0.44
    ctx.fillStyle = colorHex

    for (let i = 0; i < data.count; i++) {
      const px = data.positions[i * 3]
      const py = data.positions[i * 3 + 1]
      const pz = data.positions[i * 3 + 2]
      const [rx, ry, rz] = rotatePointForCenter(px, py, pz, lonDeg, latDeg)
      if (rz <= 0.02) continue
      const isCoast = data.isCoast[i] > 0.5
      const depth = isCoast ? 0.46 + 0.54 * Math.pow(rz, 0.52) : 0.24 + 0.6 * Math.pow(rz, 0.72)
      const horizon = Math.min(1, (rz - 0.02) / 0.12)
      const dotR = isCoast ? baseR + 0.24 : baseR
      ctx.globalAlpha = rev * op * depth * horizon
      ctx.beginPath()
      ctx.arc(cx + rx * r, cy - ry * r, dotR, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function draw(lonDeg: number, latDeg: number) {
    if (!ctx) return
    const { radiusPx } = computeCameraDistance(width, height, state.diameterFraction)
    state.radiusPx = radiusPx
    state.indiaScreen = projectGeoToOrthoScreen(
      INDIA_HANDOFF_COORDS.lon,
      INDIA_HANDOFF_COORDS.lat,
      lonDeg,
      latDeg,
      width,
      height,
      radiusPx,
      state.offsetXFraction,
    )

    ctx.clearRect(0, 0, width, height)
    const rev = Math.max(0, Math.min(1, state.reveal))
    const op = Math.max(0, Math.min(1, state.opacity))
    if (rev <= 0.005 || op <= 0.005) {
      frameSync?.({ ...state, lonDeg, latDeg })
      return
    }

    const ap = state.aperture
    if (ap.active && ap.right > ap.left && ap.bottom > ap.top) {
      // Base pass: Snow White outside aperture
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, width, height)
      ctx.moveTo(ap.right, (ap.top+ap.bottom)/2)
      ctx.ellipse((ap.right+ap.left)/2,(ap.top+ap.bottom)/2,(ap.right-ap.left)/2,(ap.bottom-ap.top)/2,0,0,2*Math.PI)
      ctx.clip('evenodd')
      drawGlobePass(lonDeg, latDeg, PALETTE.snowWhite, rev, op, false)
      ctx.restore()

      // Inverted pass: Deep Space Black (#020304) strictly inside aperture
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(ap.right, (ap.top+ap.bottom)/2)
      ctx.ellipse((ap.right+ap.left)/2,(ap.top+ap.bottom)/2,(ap.right-ap.left)/2,(ap.bottom-ap.top)/2,0,0,2*Math.PI)
      ctx.clip()
      drawGlobePass(lonDeg, latDeg, PALETTE.polarNight, rev, op, true)
      ctx.restore()
    } else {
      drawGlobePass(lonDeg, latDeg, PALETTE.snowWhite, rev, op, false)
    }

    if (state.signal) {
      const pts = state.signal
      const rx = (ap.right - ap.left) / 2, ry = (ap.bottom - ap.top) / 2
      ctx.save()
      for (let k = 0; k < pts.length; k += 4) {
        if (pts[k + 3] < 0.015) continue
        const x = pts[k], y = pts[k + 1]
        const inside = ap.active && ((x - ap.left) / rx - 1) ** 2 + ((y - ap.top) / ry - 1) ** 2 <= 1
        ctx.fillStyle = inside ? PALETTE.polarNight : PALETTE.snowWhite
        ctx.globalAlpha = op * pts[k + 3]
        const size = pts[k + 2] * 0.74
        ctx.fillRect(x - size / 2, y - size / 2, size, size)
      }
      ctx.restore()
    }
    frameSync?.({ ...state, lonDeg, latDeg })
  }

  function tick(now: number) {
    rafId = 0
    if (disposed || hidden || !state.driftEnabled) return
    if (!driftStart) driftStart = now
    const elapsed = (now - driftStart) / 1000
    const w = (Math.PI * 2) / CAMERA_CONFIG.driftPeriodSeconds
    draw(
      state.lonDeg + Math.sin(elapsed * w) * CAMERA_CONFIG.driftLonAmplitudeDeg,
      state.latDeg + Math.sin(elapsed * w * 0.71) * CAMERA_CONFIG.driftLatAmplitudeDeg,
    )
    rafId = requestAnimationFrame(tick)
  }

  function onVisibility() {
    hidden = document.visibilityState === 'hidden'
    if (hidden && rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
      driftStart = 0
    } else if (!hidden && state.driftEnabled && !rafId) {
      rafId = requestAnimationFrame(tick)
    }
  }

  document.addEventListener('visibilitychange', onVisibility)
  draw(state.lonDeg, state.latDeg)

  return {
    mode: 'canvas-fallback',
    setState(partial) {
      if (partial.signal !== undefined) state.signal = partial.signal
      if (partial.gridOpacity !== undefined) state.gridOpacity = partial.gridOpacity
      if (partial.lonDeg !== undefined) state.lonDeg = partial.lonDeg
      if (partial.latDeg !== undefined) state.latDeg = partial.latDeg
      if (partial.diameterFraction !== undefined) state.diameterFraction = partial.diameterFraction
      if (partial.reveal !== undefined) state.reveal = partial.reveal
      if (partial.offsetXFraction !== undefined) state.offsetXFraction = partial.offsetXFraction
      if (partial.opacity !== undefined) state.opacity = partial.opacity
      if (partial.aperture !== undefined) state.aperture = { ...partial.aperture }
      if (partial.driftEnabled !== undefined) state.driftEnabled = partial.driftEnabled
      draw(state.lonDeg, state.latDeg)
      if (state.driftEnabled && !rafId && !hidden) rafId = requestAnimationFrame(tick)
    },
    getState() {
      return { ...state, aperture: { ...state.aperture }, indiaScreen: { ...state.indiaScreen } }
    },
    setDriftEnabled(enabled) {
      if(state.driftEnabled===enabled) return
      state.driftEnabled = enabled
      if (!enabled) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0 }
        driftStart = 0
        draw(state.lonDeg, state.latDeg)
      } else if (!rafId && !hidden) {
        rafId = requestAnimationFrame(tick)
      }
    },
    setFrameSync(fn) {
      frameSync = fn
      fn({ ...state, aperture: { ...state.aperture }, indiaScreen: { ...state.indiaScreen } })
    },
    resize(nextW, nextH) {
      width = Math.max(nextW, 1)
      height = Math.max(nextH, 1)
      sizeCanvas()
      draw(state.lonDeg, state.latDeg)
    },
    renderNow() {
      draw(state.lonDeg, state.latDeg)
    },
    dispose() {
      disposed = true
      if (rafId) cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.remove()
    },
  }
}
