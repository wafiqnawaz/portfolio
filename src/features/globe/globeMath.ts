import { CAMERA_CONFIG } from '../../config/briefing'

const DEG = Math.PI / 180

export function llToVec3(lonDeg: number, latDeg: number, radius = 1): [number, number, number] {
  const lon = lonDeg * DEG
  const lat = latDeg * DEG
  const cl = Math.cos(lat)
  return [radius * cl * Math.sin(lon), radius * Math.sin(lat), radius * cl * Math.cos(lon)]
}

/**
 * Exact sphere tangent distance so the rendered globe subtends `effectiveHeightFraction`
 * of the viewport height, while also respecting width constraints on narrow/portrait screens.
 */
export function computeCameraDistance(
  viewportW: number,
  viewportH: number,
  desiredHeightFraction: number,
  fovDeg = CAMERA_CONFIG.fovDeg,
  radius = CAMERA_CONFIG.globeRadius,
): { distance: number; radiusPx: number } {
  const safeH = Math.max(viewportH, 1)
  const safeW = Math.max(viewportW, 1)
  const isCompact = safeW < 768 || safeW / safeH < 0.88

  const maxByHeight = isCompact
    ? Math.min(desiredHeightFraction, CAMERA_CONFIG.maxHeightFractionMobile)
    : desiredHeightFraction

  const maxRadiusByHeight = (safeH * maxByHeight) / 2
  const maxWidthFraction = isCompact
    ? CAMERA_CONFIG.maxWidthFractionMobile
    : CAMERA_CONFIG.maxWidthFractionDesktop
  const maxRadiusByWidth = (safeW * maxWidthFraction) / 2

  const targetRadiusPx = Math.min(maxRadiusByHeight, maxRadiusByWidth)
  const effectiveHeightFraction = (targetRadiusPx * 2) / safeH
  const tanHalfFov = Math.tan((fovDeg * DEG) / 2)
  const s = Math.max(0.05, effectiveHeightFraction * tanHalfFov)
  const distance = radius * Math.sqrt(1 + 1 / (s * s))

  return { distance, radiusPx: targetRadiusPx }
}

/**
 * Computes latitude/longitude graticule line segment vertices (unit sphere * radius).
 * Returns separate buffers for standard grid lines and the Equator highlight.
 */
export function buildGraticuleVertices(
  stepDeg: number,
  radius = 0.997,
): { grid: Float32Array; equator: Float32Array } {
  const grid: number[] = []
  const equator: number[] = []
  const segStep = 3

  // Parallels (latitude lines)
  for (let lat = -75; lat <= 75; lat += stepDeg) {
    const target = lat === 0 ? equator : grid
    for (let lon = -180; lon < 180; lon += segStep) {
      const a = llToVec3(lon, lat, radius)
      const b = llToVec3(lon + segStep, lat, radius)
      target.push(a[0], a[1], a[2], b[0], b[1], b[2])
    }
  }

  // Meridians (longitude lines)
  for (let lon = -180; lon < 180; lon += stepDeg) {
    for (let lat = -84; lat < 84; lat += segStep) {
      const a = llToVec3(lon, lat, radius)
      const b = llToVec3(lon, lat + segStep, radius)
      grid.push(a[0], a[1], a[2], b[0], b[1], b[2])
    }
  }

  return {
    grid: new Float32Array(grid),
    equator: new Float32Array(equator),
  }
}

/**
 * Applies the exact globe centering rotation R_x(+lat) * R_y(-lon) to a unit point,
 * matching Three.js Euler order 'XYZ' with rotation.set(latRad, -lonRad, 0).
 */
export function rotatePointForCenter(
  x: number,
  y: number,
  z: number,
  centerLonDeg: number,
  centerLatDeg: number,
): [number, number, number] {
  const lon = -centerLonDeg * DEG
  const lat = centerLatDeg * DEG
  const cl = Math.cos(lon)
  const sl = Math.sin(lon)
  const x1 = x * cl + z * sl
  const y1 = y
  const z1 = -x * sl + z * cl

  const cx = Math.cos(lat)
  const sx = Math.sin(lat)
  return [x1, y1 * cx - z1 * sx, y1 * sx + z1 * cx]
}

export interface ProjectedAnchor {
  x: number
  y: number
  /** Positive dot product facing camera (> 0 means visible on front hemisphere). */
  facing: number
  visible: boolean
}

/**
 * Exact perspective screen projection of a geographic coordinate (lonDeg, latDeg)
 * through the same globe centering rotation (R_x(+lat) * R_y(-lon)) and camera frustum
 * used by Three.js WebGLRenderer, including optional horizontal framing offset.
 */
export function projectGeoToScreen(
  targetLonDeg: number,
  targetLatDeg: number,
  centerLonDeg: number,
  centerLatDeg: number,
  viewportW: number,
  viewportH: number,
  cameraDistance: number,
  offsetXFraction = 0,
  fovDeg = CAMERA_CONFIG.fovDeg,
  radius = CAMERA_CONFIG.globeRadius,
): ProjectedAnchor {
  const [ux, uy, uz] = llToVec3(targetLonDeg, targetLatDeg, 1)
  const [rx, ry, rz] = rotatePointForCenter(ux, uy, uz, centerLonDeg, centerLatDeg)
  const wx = rx * radius + 0 // group offset applied in screen/camera space below
  const wy = ry * radius
  const wz = rz * radius

  const relZ = cameraDistance - wz
  const tanHalfFov = Math.tan((fovDeg * DEG) / 2)
  const aspect = Math.max(viewportW, 1) / Math.max(viewportH, 1)

  const ndcX = wx / (relZ * tanHalfFov * aspect)
  const ndcY = wy / (relZ * tanHalfFov)

  const centerShiftPx = offsetXFraction * viewportW
  const x = (ndcX * 0.5 + 0.5) * viewportW + centerShiftPx
  const y = (-ndcY * 0.5 + 0.5) * viewportH

  return {
    x,
    y,
    facing: rz,
    visible: rz > 0.02,
  }
}

/**
 * Orthographic fallback projection for the 2D canvas renderer (matches center & radiusPx).
 */
export function projectGeoToOrthoScreen(
  targetLonDeg: number,
  targetLatDeg: number,
  centerLonDeg: number,
  centerLatDeg: number,
  viewportW: number,
  viewportH: number,
  radiusPx: number,
  offsetXFraction = 0,
): ProjectedAnchor {
  const [ux, uy, uz] = llToVec3(targetLonDeg, targetLatDeg, 1)
  const [rx, ry, rz] = rotatePointForCenter(ux, uy, uz, centerLonDeg, centerLatDeg)
  const cx = viewportW / 2 + offsetXFraction * viewportW
  const cy = viewportH / 2
  return {
    x: cx + rx * radiusPx,
    y: cy - ry * radiusPx,
    facing: rz,
    visible: rz > 0.02,
  }
}

