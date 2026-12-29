import * as THREE from 'three'
import { CAMERA_CONFIG, GLOBE_VISUAL_CONFIG, INDIA_HANDOFF_COORDS, PALETTE } from '../../config/briefing'
import { getEarthPoints } from './earthData.generated'
import {
  buildGraticuleVertices,
  computeCameraDistance,
  projectGeoToScreen,
  type ProjectedAnchor,
} from './globeMath'

const DEG = Math.PI / 180

/** Normalized screen-space aperture rectangle in CSS pixels (top-down origin). */
export interface ApertureRect {
  left: number
  top: number
  right: number
  bottom: number
  active: boolean
}

export interface GlobeState {
  lonDeg: number
  latDeg: number
  diameterFraction: number
  reveal: number
  driftEnabled: boolean
  radiusPx: number
  /** Horizontal reframing offset as fraction of viewport width (e.g. -0.24 = left). */
  offsetXFraction: number
  /** Overall globe layer opacity multiplier (1.0 -> 0.16 in resting Subject Briefing). */
  opacity: number
  /** Screen-space Snow White aperture rect where dots & graticules invert to #020304. */
  aperture: ApertureRect
  /** Live projected coordinates of India anchor (79°E, 22°N). */
  indiaScreen: ProjectedAnchor
}

export interface GlobeController {
  readonly mode: 'webgl' | 'canvas-fallback'
  setState: (
    partial: Partial<Omit<GlobeState, 'radiusPx' | 'indiaScreen'>>,
  ) => void
  getState: () => Readonly<GlobeState>
  setDriftEnabled: (enabled: boolean) => void
  setFrameSync: (fn: (state: Readonly<GlobeState>) => void) => void
  resize: (width: number, height: number) => void
  renderNow: () => void
  dispose: () => void
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aCoast;
  uniform float uPixelRatio;
  uniform float uBaseSize;
  uniform float uCoastBoost;
  uniform float uReveal;
  varying float vFacing;
  varying float vCoast;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 worldNormal = normalize(mat3(modelMatrix) * position);
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);

    vFacing = dot(worldNormal, viewDir);
    vCoast = aCoast;

    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;

    float facingScale = mix(0.84, 1.05, smoothstep(0.0, 0.9, max(vFacing, 0.0)));
    float revealScale = mix(0.65, 1.0, smoothstep(0.0, 0.65, uReveal));
    float cssSize = (uBaseSize + aCoast * uCoastBoost) * facingScale * revealScale;

    gl_PointSize = max(1.0, cssSize * uPixelRatio);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorLight;
  uniform vec3 uColorDark;
  uniform vec4 uAperture; // physical GL pixels: minX, minY (bottom-up), maxX, maxY
  uniform float uApertureActive;
  uniform float uReveal;
  uniform float uOpacity;
  varying float vFacing;
  varying float vCoast;

  void main() {
    if (vFacing <= 0.015) discard;

    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;
    float disc = 1.0 - smoothstep(0.28, 0.5, dist);

    float depthInterior = mix(0.24, 0.84, pow(clamp(vFacing, 0.0, 1.0), 0.72));
    float depthCoast = mix(0.46, 1.00, pow(clamp(vFacing, 0.0, 1.0), 0.52));
    float brightness = mix(depthInterior, depthCoast, vCoast);

    float horizonFade = smoothstep(0.015, 0.14, vFacing);
    float alpha = disc * brightness * horizonFade * uReveal * uOpacity;
    if (alpha < 0.015) discard;

    // Pixel-exact color inversion strictly inside the expanding white geometric aperture
    float inAperture = 0.0;
    if (uApertureActive > 0.5) {
      vec2 p = gl_FragCoord.xy;
      if (length((2.0*p-uAperture.xy-uAperture.zw)/(uAperture.zw-uAperture.xy)) <= 1.0) {
        inAperture = 1.0;
      }
    }
    vec3 color = mix(uColorLight, uColorDark, inAperture);
    gl_FragColor = vec4(color, alpha);
  }
`

const LINE_VERTEX_SHADER = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const LINE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorLight;
  uniform vec3 uColorDark;
  uniform vec4 uAperture;
  uniform float uApertureActive;
  uniform float uAlpha;

  void main() {
    float inAperture = 0.0;
    if (uApertureActive > 0.5) {
      vec2 p = gl_FragCoord.xy;
      if (length((2.0*p-uAperture.xy-uAperture.zw)/(uAperture.zw-uAperture.xy)) <= 1.0) {
        inAperture = 1.0;
      }
    }
    vec3 color = mix(uColorLight, uColorDark, inAperture);
    gl_FragColor = vec4(color, uAlpha);
  }
`

export function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function createWebGLGlobe(
  container: HTMLElement,
  options: {
    onContextLost?: () => void
    onFrame?: (state: Readonly<GlobeState>) => void
  } = {},
): GlobeController {
  let width = Math.max(container.clientWidth || window.innerWidth, 1)
  let height = Math.max(container.clientHeight || window.innerHeight, 1)
  let compact = width < 768
  let dpr = Math.min(window.devicePixelRatio || 1, CAMERA_CONFIG.maxDpr)

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    stencil: false,
  })
  renderer.setPixelRatio(dpr)
  renderer.setSize(width, height)
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(
    CAMERA_CONFIG.fovDeg,
    width / height,
    CAMERA_CONFIG.near,
    CAMERA_CONFIG.far,
  )

  const globeGroup = new THREE.Group()
  globeGroup.rotation.order = 'XYZ'
  scene.add(globeGroup)

  const colorLight = new THREE.Color(PALETTE.snowWhite)
  const colorDark = new THREE.Color(PALETTE.polarNight) // #020304

  // 1. Depth-only inner occluder sphere: occludes far-side dots & graticules cleanly
  //    while staying transparent to BOTH #020304 void AND expanding #EEF4F8 aperture.
  const occluderGeo = new THREE.SphereGeometry(GLOBE_VISUAL_CONFIG.innerOccluderRadius, 64, 48)
  const occluderMat = new THREE.MeshBasicMaterial({
    color: colorDark,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  })
  const occluderMesh = new THREE.Mesh(occluderGeo, occluderMat)
  occluderMesh.renderOrder = 0
  globeGroup.add(occluderMesh)

  // 2. Aperture-aware spherical graticules (15° spacing)
  const grat = buildGraticuleVertices(GLOBE_VISUAL_CONFIG.graticuleStepDeg, 0.996)
  const gridGeo = new THREE.BufferGeometry()
  gridGeo.setAttribute('position', new THREE.BufferAttribute(grat.grid, 3))
  const gridMat = new THREE.ShaderMaterial({
    vertexShader: LINE_VERTEX_SHADER,
    fragmentShader: LINE_FRAGMENT_SHADER,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uColorLight: { value: colorLight },
      uColorDark: { value: colorDark },
      uAperture: { value: new THREE.Vector4(0, 0, 0, 0) },
      uApertureActive: { value: 0 },
      uAlpha: { value: 0 },
    },
  })
  const gridLines = new THREE.LineSegments(gridGeo, gridMat)
  gridLines.renderOrder = 1
  globeGroup.add(gridLines)

  const eqGeo = new THREE.BufferGeometry()
  eqGeo.setAttribute('position', new THREE.BufferAttribute(grat.equator, 3))
  const eqMat = new THREE.ShaderMaterial({
    vertexShader: LINE_VERTEX_SHADER,
    fragmentShader: LINE_FRAGMENT_SHADER,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uColorLight: { value: colorLight },
      uColorDark: { value: colorDark },
      uAperture: { value: new THREE.Vector4(0, 0, 0, 0) },
      uApertureActive: { value: 0 },
      uAlpha: { value: 0 },
    },
  })
  const equatorLines = new THREE.LineSegments(eqGeo, eqMat)
  equatorLines.renderOrder = 2
  globeGroup.add(equatorLines)

  // 3. Single GPU-batched Natural Earth land point cloud (cached)
  let pointsData = getEarthPoints(compact)
  const pointGeo = new THREE.BufferGeometry()
  pointGeo.setAttribute('position', new THREE.BufferAttribute(pointsData.positions, 3))
  pointGeo.setAttribute('aCoast', new THREE.BufferAttribute(pointsData.isCoast, 1))

  const pointMat = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uColorLight: { value: colorLight },
      uColorDark: { value: colorDark },
      uAperture: { value: new THREE.Vector4(0, 0, 0, 0) },
      uApertureActive: { value: 0 },
      uPixelRatio: { value: dpr },
      uBaseSize: {
        value: compact ? GLOBE_VISUAL_CONFIG.mobileDotSizePx : GLOBE_VISUAL_CONFIG.desktopDotSizePx,
      },
      uCoastBoost: { value: GLOBE_VISUAL_CONFIG.coastSizeBoostPx },
      uReveal: { value: 0 },
      uOpacity: { value: 1 },
    },
  })
  const pointCloud = new THREE.Points(pointGeo, pointMat)
  pointCloud.renderOrder = 3
  globeGroup.add(pointCloud)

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
  let hidden = typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  let driftAnchorTime = 0
  let dirty = true

  function syncApertureUniforms() {
    const { left, top, right, bottom, active } = state.aperture
    // Convert CSS top-down rect into physical bottom-up gl_FragCoord coordinates
    const minX = left * renderer.domElement.width / width
    const maxX = right * renderer.domElement.width / width
    const minY = (height - bottom) * renderer.domElement.height / height
    const maxY = (height - top) * renderer.domElement.height / height
    const flag = active ? 1 : 0

    for (const mat of [pointMat, gridMat, eqMat]) {
      mat.uniforms.uAperture.value.set(minX, minY, maxX, maxY)
      mat.uniforms.uApertureActive.value = flag
    }
  }

  function applyAndRender(lonDeg: number, latDeg: number) {
    const { distance, radiusPx } = computeCameraDistance(
      width,
      height,
      state.diameterFraction,
      CAMERA_CONFIG.fovDeg,
      CAMERA_CONFIG.globeRadius,
    )
    state.radiusPx = radiusPx

    // Apply exact perspective projection offset via camera.setViewOffset so there is zero parallax skew
    const shiftPx = state.offsetXFraction * width
    if (Math.abs(shiftPx) > 0.25) {
      camera.setViewOffset(width, height, -shiftPx, 0, width, height)
    } else {
      camera.clearViewOffset()
    }
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)

    globeGroup.rotation.set(latDeg * DEG, -lonDeg * DEG, 0)

    const rev = Math.max(0, Math.min(1, state.reveal))
    const op = Math.max(0, Math.min(1, state.opacity))
    pointMat.uniforms.uReveal.value = rev
    pointMat.uniforms.uOpacity.value = op
    // Slightly firmer dark graticule legibility when inverted at low opacity over Snow White
    const gratBoost = state.aperture.active ? 1.25 : 1.0
    gridMat.uniforms.uAlpha.value = Math.min(0.45, GLOBE_VISUAL_CONFIG.graticuleOpacity * rev * op * gratBoost)
    eqMat.uniforms.uAlpha.value = Math.min(0.55, GLOBE_VISUAL_CONFIG.equatorOpacity * rev * op * gratBoost)
    syncApertureUniforms()

    state.indiaScreen = projectGeoToScreen(
      INDIA_HANDOFF_COORDS.lon,
      INDIA_HANDOFF_COORDS.lat,
      lonDeg,
      latDeg,
      width,
      height,
      distance,
      state.offsetXFraction,
      CAMERA_CONFIG.fovDeg,
      CAMERA_CONFIG.globeRadius,
    )

    renderer.render(scene, camera)
    frameSync?.({ ...state, lonDeg, latDeg })
    dirty = false
  }

  function tick(now: number) {
    rafId = 0
    if (disposed || hidden) return

    if (state.driftEnabled && state.reveal > 0.01) {
      if (driftAnchorTime === 0) driftAnchorTime = now
      const elapsed = (now - driftAnchorTime) / 1000
      const w = (Math.PI * 2) / CAMERA_CONFIG.driftPeriodSeconds
      const dLon = Math.sin(elapsed * w) * CAMERA_CONFIG.driftLonAmplitudeDeg
      const dLat = Math.sin(elapsed * w * 0.71) * CAMERA_CONFIG.driftLatAmplitudeDeg
      applyAndRender(state.lonDeg + dLon, state.latDeg + dLat)
      rafId = requestAnimationFrame(tick)
      return
    }

    if (dirty) applyAndRender(state.lonDeg, state.latDeg)
  }

  function schedule() {
    if (disposed || hidden || rafId) return
    rafId = requestAnimationFrame(tick)
  }

  function onVisibilityChange() {
    hidden = document.visibilityState === 'hidden'
    if (hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      driftAnchorTime = 0
    } else if (state.driftEnabled || dirty) {
      dirty = true
      schedule()
    }
  }

  function onContextLost(e: Event) {
    e.preventDefault()
    if (!disposed) options.onContextLost?.()
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

  applyAndRender(state.lonDeg, state.latDeg)

  return {
    mode: 'webgl',
    setState(partial) {
      if (partial.lonDeg !== undefined) state.lonDeg = partial.lonDeg
      if (partial.latDeg !== undefined) state.latDeg = partial.latDeg
      if (partial.diameterFraction !== undefined) state.diameterFraction = partial.diameterFraction
      if (partial.reveal !== undefined) state.reveal = partial.reveal
      if (partial.offsetXFraction !== undefined) state.offsetXFraction = partial.offsetXFraction
      if (partial.opacity !== undefined) state.opacity = partial.opacity
      if (partial.aperture !== undefined) state.aperture = { ...partial.aperture }
      if (partial.driftEnabled !== undefined) {
        state.driftEnabled = partial.driftEnabled
        if (!partial.driftEnabled) driftAnchorTime = 0
      }
      dirty = true
      applyAndRender(state.lonDeg, state.latDeg)
      if (state.driftEnabled) schedule()
    },
    getState() {
      return { ...state, aperture: { ...state.aperture }, indiaScreen: { ...state.indiaScreen } }
    },
    setDriftEnabled(enabled) {
      if(state.driftEnabled===enabled) return
      state.driftEnabled = enabled
      if (!enabled) {
        driftAnchorTime = 0
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        applyAndRender(state.lonDeg, state.latDeg)
      } else {
        driftAnchorTime = 0
        schedule()
      }
    },
    setFrameSync(fn) {
      frameSync = fn
      fn({ ...state, aperture: { ...state.aperture }, indiaScreen: { ...state.indiaScreen } })
    },
    resize(nextW, nextH) {
      width = Math.max(nextW, 1)
      height = Math.max(nextH, 1)
      const nextCompact = width < 768
      dpr = Math.min(window.devicePixelRatio || 1, CAMERA_CONFIG.maxDpr)
      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      pointMat.uniforms.uPixelRatio.value = dpr
      pointMat.uniforms.uBaseSize.value = nextCompact
        ? GLOBE_VISUAL_CONFIG.mobileDotSizePx
        : GLOBE_VISUAL_CONFIG.desktopDotSizePx

      if (nextCompact !== compact) {
        compact = nextCompact
        pointsData = getEarthPoints(compact)
        pointGeo.setAttribute('position', new THREE.BufferAttribute(pointsData.positions, 3))
        pointGeo.setAttribute('aCoast', new THREE.BufferAttribute(pointsData.isCoast, 1))
      }

      dirty = true
      applyAndRender(state.lonDeg, state.latDeg)
    },
    renderNow() {
      applyAndRender(state.lonDeg, state.latDeg)
    },
    dispose() {
      disposed = true
      if (rafId) cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      occluderGeo.dispose()
      occluderMat.dispose()
      gridGeo.dispose()
      gridMat.dispose()
      eqGeo.dispose()
      eqMat.dispose()
      pointGeo.dispose()
      pointMat.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
