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
  initialLonDeg: 105,
  initialLatDeg: 10,
  /** Final resting orientation centered on India. */
  finalLonDeg: 79,
  finalLatDeg: 22,
  /** Apparent globe diameter as a fraction of viewport height. */
  revealDiameterFraction: 0.57,
  finalDiameterFraction: 0.93,
  heroOffset: 0.176,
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
  morph: 1.3,
  sphere: 1.9,
  poster: 2.7,
  ready: 3.2,
} as const

export const GLOBE_VISUAL_CONFIG = {
  graticuleStepDeg: 15,
  graticuleOpacity: 0.145,
  equatorOpacity: 0.22,
  limbOpacity: 0.24,
  outerRingScale: 1.055,
  innerOccluderRadius: 0.994,
  /** CSS pixel point-sprite sizes (anti-aliased visual dot diameter ~1.4–2.0px). */
  desktopDotSizePx: 2.95,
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
  scrollSegmentVh: 145,
  scrubSeconds: 0.22,
  /** Moderate camera zoom toward India (93% -> 97% viewport height). */
  tightDiameterFraction: 0.97,
  /** Quiet background globe reframe on final Subject Briefing (reduced density behind bio). */
  settledDiameterFraction: 0.78,
  settledOffsetXFraction: 0.22,
  settledGlobeOpacity: 0.11,
  /** Slight camera tilt toward India during zoom. */
  tightLatDeg: 21.2,
} as const

export const RECORDS_SCROLL_CONFIG = {
  /** Legacy reference span keeping About -> Work (0..68.4vh) byte-identical. */
  scrollSegmentVh: 360,
  workHold: 0.19,
  archiveStart: 0.3567,
  archiveReady: 0.5289,
  archiveHold: 0.6361,
} as const

/**
 * Single source of truth for V3.4 continuous chapter transitions (vh along scroll track).
 * M02 (0–145vh) and About -> Work (145–213.4vh) remain byte-identical to V3.2.1.
 */
export const TIMELINE_VH = {
  aboutStart: 145,
  workSettled: 213.4, // 145 + 68.4
  workHoldEnd: 273.4, // 60.0vh settled Work hold
  workToArchiveEnd: 335.4, // 62.0vh Work -> Archive material transformation
  archiveHoldEnd: 413.4, // 78.0vh settled Archive hold
  archiveToInterestsEnd: 445.4, // 32.0vh Archive -> Interests frosted traversal
  interestsHoldEnd: 521.4, // 76.0vh settled Interests hold
  interestsToContactEnd: 555.4, // 34.0vh Interests -> Contact last print turn
  total: 610, // 54.6vh settled Contact hold
} as const

export const BEYOND_SCROLL_CONFIG = {
  /** Desktop scroll distance reserved for settled Milestone 04 Side Quests (vh). */
  scrollSegmentVh: 76,
  entryStart: 0,
  entryEnd: 1,
  tileWidthAt1440: 422,
  gapPx: 24,
  edgeBend: .34,
  hoverScale: 1.018,
  deadZone: .33,
  speed: 290,
  accelerateMs: 150,
  decelerateMs: 210,
  openDurationMs: 750,
  closeDurationMs: 550,
  textRevealDelayMs: 420,
  textRevealDurationMs: 280,
} as const

export const CONTACT_VH = 54.6
