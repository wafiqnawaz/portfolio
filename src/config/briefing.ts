/**
 * Centralized design tokens, camera choreography parameters, and geography constants
 * for Milestone 01 — Initialization / Earth Reveal.
 *
 * Palette lock: ONLY Polar Night (#020304), Snow White (#EEF4F8), Signal Red (#E53935).
 * All intermediate tones are derived strictly from those three colors.
 */

export const PALETTE = {
  calibrationVoid: '#020304',
  polarNight: '#020304',
  snowWhite: '#EEF4F8',
  signalRed: '#E53935',
} as const

export const CAMERA_CONFIG = {
  fovDeg: 34,
  near: 0.1,
  far: 40,
  globeRadius: 1,
  /** Maximum WebGL device pixel ratio per performance spec. */
  maxDpr: 1.5,
  /** Starting orientation at reveal (Western Pacific / Maritime SE Asia). */
  initialLonDeg: 130,
  initialLatDeg: 10,
  /** Final resting orientation centered on India. */
  finalLonDeg: 79,
  finalLatDeg: 22,
  /** Apparent globe diameter as a fraction of viewport height. */
  revealDiameterFraction: 0.45,
  finalDiameterFraction: 0.79,
  /** Horizontal safety clamp on portrait/narrow viewports (fraction of width). */
  maxWidthFractionDesktop: 0.64,
  maxWidthFractionMobile: 0.9,
  /** Vertical safety cap so framing chrome remains unobstructed. */
  maxHeightFractionMobile: 0.62,
  /** Tightly bounded ambient drift after India is centered (degrees). */
  driftLonAmplitudeDeg: 1.45,
  driftLatAmplitudeDeg: 0.55,
  driftPeriodSeconds: 20,
} as const

export const TIMELINE_CONFIG = {
  /** 0.00–0.65s: Frame corners, irregular ticks, and central registration construct. */
  frameInEnd: 0.65,
  /** 0.65–1.95s: One slow Signal Red horizontal scan line traverses vertically. */
  scanStart: 0.65,
  scanEnd: 1.95,
  /** 1.95–2.45s: Registration settles; CALIBRATION COMPLETE beat. */
  settleStart: 1.95,
  settleEnd: 2.45,
  /** 2.45–3.25s: Frame & registration ring expand into globe housing; Earth appears. */
  morphStart: 2.45,
  morphEnd: 3.25,
  /** 3.25–5.00s: Earth rotates and camera steadily approaches India. */
  approachStart: 3.25,
  approachEnd: 5.0,
  totalDuration: 5.0,
} as const

export const GLOBE_VISUAL_CONFIG = {
  graticuleStepDeg: 15,
  graticuleOpacity: 0.145,
  equatorOpacity: 0.22,
  limbOpacity: 0.24,
  outerRingScale: 1.055,
  innerOccluderRadius: 0.994,
  /** CSS pixel point-sprite sizes (anti-aliased visual dot diameter ~1.4–2.0px). */
  desktopDotSizePx: 2.45,
  mobileDotSizePx: 2.2,
  coastSizeBoostPx: 0.65,
} as const

export const INDIA_HANDOFF_COORDS = {
  lon: 79,
  lat: 22,
  label: 'INDIA',
  sublabel: 'SUBJECT REGION',
  /** Marker activates strictly on scroll in Milestone 02 (inactive during Milestone 01 resting frame). */
  markerActive: false,
} as const

export const SUBJECT_SCROLL_CONFIG = {
  /** Desktop scroll distance for Milestone 02 transition (vh). */
  scrollSegmentVh: 120,
  scrubSeconds: 0.22,
  /** Moderate camera zoom toward India (79% -> 86% viewport height). */
  tightDiameterFraction: 0.86,
  /** Quiet background globe reframe on final Subject Briefing (reduced density behind bio). */
  settledDiameterFraction: 0.78,
  settledOffsetXFraction: 0.21,
  settledGlobeOpacity: 0.12,
  /** Slight camera tilt toward India during zoom. */
  tightLatDeg: 21.2,
} as const

export const RECORDS_SCROLL_CONFIG = {
  /** Desktop scroll distance reserved for Milestone 03 Work Records (vh). */
  scrollSegmentVh: 360,
  /** Starting perspective for the depth carousel rail (px). */
  perspectivePx: 1450,
  /** Depth separation between receding records along Z axis (px, 200–260). */
  depthStepPx: 240,
  /** Lateral separation between receding records along X axis (px, 100–160). */
  lateralStepPx: 155,
  /** Receding card Y-axis rotation angle (deg, 18–22). */
  recedingRotateYDeg: -18,
  /** Focused record Y-axis rotation (strictly flat). */
  focusedRotateYDeg: 0,
  /** Max subtle blur on far receding records (px, 0–2, never on active text). */
  maxRecedingBlurPx: 1.5,
  /** Normalized hold centers inside local m03 [0..1] for each of the 4 records. */
  recordHoldCenters: [0.19, 0.45, 0.7, 0.94] as const,
} as const

export const BEYOND_SCROLL_CONFIG = {
  /** Desktop scroll distance reserved for Milestone 04 Beyond the Terminal (vh). */
  scrollSegmentVh: 150,
  /** Maximum restrained horizontal skew during active pointer drag (degrees). */
  maxDragSkewDeg: 3.25,
  stiffness: 288,
  damping: 29,
  /** Maximum SVG displacement scale during active pointer drag (px). */
  maxDragDisplacementPx: 26,
} as const

export const CONTACT_VH = 110
