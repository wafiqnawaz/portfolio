import { useIndiaOverlay } from './useIndiaOverlay'
import { clamp01, seg, easeOut, easeInOut, mix } from './motion'
import { OpenChannel, type ChannelHandle } from '../contact/OpenChannel'
import { useMasterTimeline } from './useMasterTimeline'
import { projectGeoToOrthoScreen, projectGeoToScreen } from '../globe/globeMath'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  BEYOND_SCROLL_CONFIG,
  CAMERA_CONFIG,
  CONTACT_VH,
  INDIA_HANDOFF_COORDS,
  RECORDS_SCROLL_CONFIG,
  SUBJECT_SCROLL_CONFIG,
  TIMELINE_CONFIG,
} from '../../config/briefing'
import { WorkRecordsStage, type WorkRecordsHandle } from '../archive/WorkRecordsStage'
import { BeyondTerminalStage, type BeyondTerminalHandle } from '../beyond/BeyondTerminalStage'
import { CalibrationLayer } from '../calibration/CalibrationLayer'
import { GlobeStage } from '../globe/GlobeStage'
import { computeCameraDistance } from '../globe/globeMath'
import type { ApertureRect, GlobeController } from '../globe/globeScene'
import { SubjectBriefing } from '../subject/SubjectBriefing'
import { createOpeningHandoff, type ActiveChapter, type OpeningPhase } from './handoff'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const M02_VH = SUBJECT_SCROLL_CONFIG.scrollSegmentVh
const M03_VH = RECORDS_SCROLL_CONFIG.scrollSegmentVh
const M04_VH = BEYOND_SCROLL_CONFIG.scrollSegmentVh
const TOTAL_SCROLL_VH = M02_VH + M03_VH + M04_VH + CONTACT_VH
const M04_END = 1 - CONTACT_VH / TOTAL_SCROLL_VH
const M02_END = M02_VH / TOTAL_SCROLL_VH
const M03_END = (M02_VH + M03_VH) / TOTAL_SCROLL_VH

function ArrowDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5V13.5M3.5 9L8 13.5L12.5 9" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function readViewportLabel(): string {
  if (typeof window === 'undefined') return '0 × 0'
  return `${window.innerWidth} × ${window.innerHeight}`
}

function mixHex(a: [number, number, number], b: [number, number, number], t: number): string {
  const r = Math.round(mix(a[0], b[0], t))
  const g = Math.round(mix(a[1], b[1], t))
  const bl = Math.round(mix(a[2], b[2], t))
  return `rgb(${r}, ${g}, ${bl})`
}

const LIGHT_RGB: [number, number, number] = [238, 244, 248] // #EEF4F8
const DARK_RGB: [number, number, number] = [2, 3, 4] // #020304

export function OpeningExperience() {
  const channelRef = useRef<ChannelHandle>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLElement>(null)
  const globeRef = useRef<GlobeController | null>(null)
  const recordsRef = useRef<WorkRecordsHandle>(null)
  const beyondRef = useRef<BeyondTerminalHandle>(null)
  const introTlRef = useRef<gsap.core.Timeline | null>(null)
  const exploreBtnRef = useRef<HTMLButtonElement>(null)
  const handoffRef = useRef(createOpeningHandoff())
  const isMountedRef = useRef(true)
  const scrollProgressRef = useRef(0)

  // Imperative DOM refs for zero-React-rerender scroll choreography
  const apertureRef = useRef<HTMLDivElement>(null)
  const progressFillRef = useRef<HTMLDivElement>(null)
  const heroOverlayRef = useRef<HTMLDivElement>(null)
  const exploreWrapRef = useRef<HTMLDivElement>(null)

  const [globeReady, setGlobeReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
      : false,
  )
  const [phase, setPhase] = useState<OpeningPhase>(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
      ? 'ready'
      : 'calibrating',
  )
  const [chapter, setChapter] = useState<ActiveChapter>('00 / INITIALIZATION')
  const [rendererMode, setRendererMode] = useState<'webgl' | 'canvas-fallback'>('webgl')
  const [viewportLabel, setViewportLabel] = useState<string>(readViewportLabel)
  const [calibrationSettled, setCalibrationSettled] = useState(false)
  const { syncMarkerOverlay, marker } = useIndiaOverlay(scrollProgressRef, handoffRef)
  const applyScrollProgress = useCallback((globalRaw: number, instant = false) => {
    const gp = clamp01(globalRaw)
    if (!gp && introTlRef.current && introTlRef.current.progress() < 1) return
    const p = instant ? Number(gp >= M02_END * 0.5) : clamp01(gp / M02_END) // local Milestone 02 progress [0..1]
    const m03 = clamp01((gp - M02_END) / (M03_END - M02_END)) // local Milestone 03 progress [0..1]
    const m04 = clamp01((gp - M03_END) / (M04_END - M03_END))
    const m05 = clamp01((gp - M04_END) / (1 - M04_END))
    const close = instant ? Number(m05 >= 0.22) : easeInOut(seg(m05, 0, 0.22))
    handoffRef.current.m05Progress = m05
    channelRef.current?.applyProgress(m05)

    scrollProgressRef.current = p
    handoffRef.current.scrollProgress = gp
    handoffRef.current.m02Progress = p
    handoffRef.current.m03Progress = m03
    handoffRef.current.m04Progress = m04

    const stage = stageRef.current
    const globe = globeRef.current
    if (!stage || !globe) return

    if (gp > 0 && introTlRef.current && introTlRef.current.progress() < 1) {
      introTlRef.current.progress(1)
    }

    if (gp === 0) {
      handoffRef.current.releaseGlobeToIdle()
    } else {
      handoffRef.current.claimGlobeForScroll()
    }

    // 0.00–0.18 (M02): Opening heading masks cleanly away
    const headOut = easeInOut(seg(p, 0, 0.16))
    if (heroOverlayRef.current) {
      heroOverlayRef.current.style.opacity = String(1 - headOut)
      heroOverlayRef.current.style.transform = `translateY(${(-headOut * 22).toFixed(1)}px)`
    }
    if (exploreWrapRef.current) {
      const exOut = easeInOut(seg(p, 0, 0.12))
      exploreWrapRef.current.inert = p > 0.08
      exploreWrapRef.current.style.opacity = String(1 - exOut)
      exploreWrapRef.current.style.pointerEvents = p > 0.08 ? 'none' : 'auto'
    }

    // Globe camera choreography (reverses cleanly across M02, hides behind archive in M03)
    const zoomT = easeInOut(seg(p, 0.18, 0.38))
    const reframeT = easeInOut(seg(p, 0.65, 0.82))
    const archiveCoverT = instant ? Number(m03 > 0.06) : easeInOut(seg(m03, 0, 0.15))

    const diameterBase = mix(
      CAMERA_CONFIG.finalDiameterFraction,
      SUBJECT_SCROLL_CONFIG.tightDiameterFraction,
      zoomT,
    )
    const diameterFraction = mix(diameterBase, SUBJECT_SCROLL_CONFIG.settledDiameterFraction, reframeT)
    const latDeg = mix(CAMERA_CONFIG.finalLatDeg, SUBJECT_SCROLL_CONFIG.tightLatDeg, zoomT)
    const offsetXFraction = mix(0.082 * (1 - zoomT), SUBJECT_SCROLL_CONFIG.settledOffsetXFraction, reframeT)
    const opacity =
      mix(1, SUBJECT_SCROLL_CONFIG.settledGlobeOpacity, easeInOut(seg(p, 0.51, 0.72))) * (1 - archiveCoverT)

    const w = stage.clientWidth,
      h = stage.clientHeight
    const t = easeInOut(seg(p, 0.38, 0.65))
    const { distance, radiusPx } = computeCameraDistance(w, h, diameterFraction)
    const coords = [
      INDIA_HANDOFF_COORDS.lon,
      INDIA_HANDOFF_COORDS.lat,
      CAMERA_CONFIG.finalLonDeg,
      latDeg,
      w,
      h,
    ] as const
    const origin =
      globe.mode === 'webgl'
        ? projectGeoToScreen(...coords, distance, offsetXFraction)
        : projectGeoToOrthoScreen(...coords, radiusPx, offsetXFraction)
    const rx = t * Math.hypot(w, h) * (0.92 + 0.08 * t)
    const ry = rx * (1 - 0.15 * Math.sin(t * Math.PI))
    const aperture: ApertureRect = {
      left: origin.x - rx,
      right: origin.x + rx,
      top: origin.y - ry,
      bottom: origin.y + ry,
      active: t > 0,
    }
    if (apertureRef.current) {
      apertureRef.current.style.clipPath = `ellipse(${rx}px ${ry}px at ${origin.x}px ${origin.y}px)`
      apertureRef.current.style.opacity = t ? '1' : '0'
      apertureRef.current.style.visibility = archiveCoverT === 1 ? 'hidden' : 'visible'
    }
    if (archiveCoverT < 1 || globe.getState().opacity > 0)
      globe.setState({
        lonDeg: CAMERA_CONFIG.finalLonDeg,
        latDeg,
        diameterFraction,
        reveal: 1,
        offsetXFraction,
        opacity,
        aperture,
      })

    // Invert outer frame & HUD smoothly:
    // Dark (M01) -> Light (M02) -> Dark (M03) -> Light (M04 Beyond the Terminal)
    const invToLight = easeInOut(seg(p, 0.46, 0.63))
    const invBackDark = instant ? archiveCoverT : easeInOut(seg(m03, 0.02, 0.14))
    const invM04Light = instant ? Number(m04 >= 0.1) : easeInOut(seg(m04, 0.12, 0.19))
    const uiInv = clamp01(invToLight * (1 - invBackDark) + invM04Light * (1 - close))
    const fgColor = mixHex(LIGHT_RGB, DARK_RGB, uiInv)
    stage.style.setProperty('--hud-fg', fgColor)
    stage.style.setProperty(
      '--hud-muted',
      `rgba(${Math.round(mix(238, 2, uiInv))}, ${Math.round(mix(244, 3, uiInv))}, ${Math.round(mix(248, 4, uiInv))}, ${mix(0.56, 0.58, uiInv).toFixed(2)})`,
    )
    stage.style.setProperty(
      '--hud-rule',
      `rgba(${Math.round(mix(238, 2, uiInv))}, ${Math.round(mix(244, 3, uiInv))}, ${Math.round(mix(248, 4, uiInv))}, ${mix(0.28, 0.22, uiInv).toFixed(2)})`,
    )
    stage.style.setProperty(
      '--hud-bg',
      `rgba(${Math.round(mix(2, 238, uiInv))}, ${Math.round(mix(3, 244, uiInv))}, ${Math.round(mix(4, 248, uiInv))}, ${mix(0.88, 0.9, uiInv).toFixed(2)})`,
    )

    // Consistent aligned chapter numbering: 00 -> 01 -> 02 -> 03
    const nextChapter: ActiveChapter =
      close > 0.45
        ? '04 / OPEN CHANNEL'
        : m04 >= 0.1
          ? '03 / BEYOND THE TERMINAL'
          : m03 >= 0.06
            ? '02 / WORK RECORDS'
            : p >= 0.48
              ? '01 / SUBJECT IDENTIFIED'
              : '00 / INITIALIZATION'
    if (handoffRef.current.chapter !== nextChapter) {
      handoffRef.current.chapter = nextChapter
      if (isMountedRef.current) setChapter(nextChapter)
    }
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${gp.toFixed(4)})`
    }

    // Subject Briefing reveal (M02 0.63–0.78) & clean retraction (M03 0.00–0.15)
    if (p > 0.1) {
      const img = stage.querySelector<HTMLImageElement>('[data-sub-portrait]:not([src])')
      if (img) img.src = img.dataset.source!
    }
    const subLayer = stage.querySelector<HTMLElement>('.subject-stage-layer')
    if (subLayer) {
      const visible = p > 0.65 && archiveCoverT < 1
      subLayer.style.visibility = visible ? 'visible' : 'hidden'
      subLayer.style.opacity = visible ? '1' : '0'
    }
    const subRoot =
      p > 0.65 && archiveCoverT < 1 && stage.querySelector<HTMLElement>('[data-subject-content]')
    if (subRoot) {
      const activeSub = p > 0.65 && archiveCoverT < 1
      subRoot.style.pointerEvents = p > 0.7 && m03 < 0.06 ? 'auto' : 'none'
      const masks = subRoot.querySelectorAll<HTMLElement>('[data-sub-mask]')
      masks.forEach((el, idx) => {
        const mt = easeOut(seg(p, 0.65 + idx * 0.03, 0.75 + idx * 0.03))
        el.style.clipPath = `inset(${((1 - mt) * 100).toFixed(1)}% 0% 0% 0%)`
        el.style.transform = `translateY(${((1 - mt) * 18).toFixed(1)}px)`
      })
      const reveals = subRoot.querySelectorAll<HTMLElement>('[data-sub-reveal]')
      reveals.forEach((el, idx) => {
        const rt = easeOut(seg(p, 0.66 + idx * 0.02, 0.76 + idx * 0.02))
        el.style.opacity = String(activeSub ? rt : 0)
        el.style.transform = `translateY(${((1 - rt) * 12).toFixed(1)}px)`
      })
      const portrait = subRoot.querySelector<HTMLElement>('[data-sub-portrait]')
      if (portrait) {
        const pt = easeOut(seg(p, 0.65, 0.82))
        portrait.style.transform = `translateY(${(1 - pt) * 28}px)`
        portrait.style.clipPath = pt === 1 ? 'none' : `ellipse(${pt * 92}% ${pt * 115}% at 50% 45%)`
        portrait.style.opacity = String(activeSub ? pt : 0)
      }
    }

    const exit = instant ? Number(m04 >= 0.1) : easeInOut(seg(m04, 0, 0.1))
    handoffRef.current.activeRecordIndex = recordsRef.current?.applyProgress(m03, exit) ?? 0
    beyondRef.current?.applyProgress(m04, close)
  }, [])

  const handleGlobeReady = useCallback((controller: GlobeController) => {
    const previous = globeRef.current
    if (previous && previous !== controller) controller.setState(previous.getState())
    globeRef.current = controller
    handoffRef.current.globe = controller
    handoffRef.current.rendererMode = controller.mode
    setRendererMode(controller.mode)
    setGlobeReady(true)
  }, [])

  const handleModeChange = useCallback((mode: 'webgl' | 'canvas-fallback') => {
    handoffRef.current.rendererMode = mode
    setRendererMode(mode)
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    handoffRef.current.stageElement = stageRef.current
    window.__WAFIQ_OPENING_HANDOFF__ = handoffRef.current

    const onResize = () => {
      setViewportLabel(readViewportLabel())
      ScrollTrigger.refresh()
    }
    window.addEventListener('resize', onResize, { passive: true })

    const rmMq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const onRmChange = () => {
      const next = Boolean(rmMq?.matches)
      setReducedMotion(next)
      handoffRef.current.reducedMotion = next
      if (next) globeRef.current?.setDriftEnabled(false)
    }
    handoffRef.current.reducedMotion = Boolean(rmMq?.matches)
    rmMq?.addEventListener('change', onRmChange)

    const onExplore = () => handoffRef.current.scrollToSubject()
    window.addEventListener('wafiq:explore-requested', onExplore)

    return () => {
      isMountedRef.current = false
      window.removeEventListener('resize', onResize)
      rmMq?.removeEventListener('change', onRmChange)
      window.removeEventListener('wafiq:explore-requested', onExplore)
      if (window.__WAFIQ_OPENING_HANDOFF__ === handoffRef.current) {
        delete window.__WAFIQ_OPENING_HANDOFF__
      }
    }
  }, [])

  const applyFinalRestingFrame = useCallback((enableDrift: boolean) => {
    const globe = globeRef.current
    if (globe) {
      globe.setState({
        lonDeg: CAMERA_CONFIG.finalLonDeg,
        latDeg: CAMERA_CONFIG.finalLatDeg,
        diameterFraction: CAMERA_CONFIG.finalDiameterFraction,
        reveal: 1,
        offsetXFraction: 0.082,
        opacity: 1,
        aperture: { left: 0, top: 0, right: 0, bottom: 0, active: false },
        driftEnabled: enableDrift,
      })
    }
    handoffRef.current.phase = 'ready'
    if (isMountedRef.current) {
      setCalibrationSettled(true)
      setPhase('ready')
    }
  }, [])

  // 1. Unified 5.00s Opening Calibration + Earth Reveal Timeline
  useGSAP(
    () => {
      if (!globeReady || !globeRef.current) return

      const globe = globeRef.current
      const cameraProxy = {
        lon: CAMERA_CONFIG.initialLonDeg,
        lat: CAMERA_CONFIG.initialLatDeg,
        diameter: CAMERA_CONFIG.revealDiameterFraction,
        reveal: 0,
      }

      const q = gsap.utils.selector(stageRef)
      const calStage = q('[data-cal-stage]')
      const calVoid = q('[data-cal-void]')
      const calFrame = q('[data-cal-frame]')
      const calEdges = q('[data-cal-edge]')
      const calCorners = q('[data-cal-corner]')
      const calTicks = q('[data-cal-ticks]')
      const calAxes = q('[data-cal-axis]')
      const calOptic = q('[data-cal-optic]')
      const calInnerGeom = q('[data-cal-inner-geom]')
      const calCenterPip = q('[data-cal-center-pip]')
      const calComplete = q('[data-cal-complete]')
      const calScanline = q('[data-cal-scanline]')
      const calScanReveal = q('[data-cal-scan-reveal]')
      const bandTop = q('[data-cal-band="top"]')
      const bandMid = q('[data-cal-band="mid"]')
      const bandLow = q('[data-cal-band="low"]')
      const readoutTop = q('[data-cal-readout="top"]')
      const readoutLow = q('[data-cal-readout="low"]')

      const frameLines = q('.vf-corner')
      const topRail = q('[data-top-rail]')
      const bottomRail = q('[data-bottom-rail]')
      const finalHeaderStatus = q('[data-status-lookup]')
      const heroEyebrow = q('[data-hero-eyebrow]')
      const heroLines = q('[data-hero-line]')
      const exploreWrap = q('[data-explore-wrap]')

      const syncGlobe = () => {
        if (scrollProgressRef.current > 0.002) return
        globeRef.current?.setState({
          lonDeg: cameraProxy.lon,
          latDeg: cameraProxy.lat,
          diameterFraction: cameraProxy.diameter,
          reveal: cameraProxy.reveal,
          offsetXFraction:
            (0.082 * (cameraProxy.diameter - CAMERA_CONFIG.revealDiameterFraction)) /
            (CAMERA_CONFIG.finalDiameterFraction - CAMERA_CONFIG.revealDiameterFraction),
          opacity: 1,
          aperture: { left: 0, top: 0, right: 0, bottom: 0, active: false },
        })
      }

      const vw = stageRef.current?.clientWidth || window.innerWidth
      const vh = stageRef.current?.clientHeight || window.innerHeight
      const revealInfo = computeCameraDistance(vw, vh, CAMERA_CONFIG.revealDiameterFraction)
      const opticBaseSize = Math.min(vh * 0.55, 460)
      const opticRingRadius = (opticBaseSize * 176) / 440
      const morphScale = revealInfo.radiusPx / Math.max(opticRingRadius, 1)

      gsap.set(frameLines, { scaleX: 0, scaleY: 0 })
      gsap.set([topRail, bottomRail], { opacity: 0 })
      gsap.set(finalHeaderStatus, { opacity: 0, y: 6 })
      gsap.set(heroEyebrow, { opacity: 0, x: -8 })
      gsap.set(heroLines, { clipPath: 'inset(100% 0% 0% 0%)', y: 20 })
      gsap.set(exploreWrap, { opacity: 0, y: 10 })

      if (reducedMotion) {
        gsap.set(calStage, { autoAlpha: 0 })
        gsap.set(frameLines, { scaleX: 1, scaleY: 1 })
        gsap.set([topRail, bottomRail], { opacity: 1 })
        gsap.set(finalHeaderStatus, { opacity: 1, y: 0 })
        gsap.set(heroEyebrow, { opacity: 1, x: 0 })
        gsap.set(heroLines, { clipPath: 'inset(0% 0% 0% 0%)', y: 0 })
        gsap.set(exploreWrap, { opacity: 1, y: 0 })
        applyFinalRestingFrame(false)
        introTlRef.current = null
        handoffRef.current.timeline = null
        return
      }

      gsap.set(calStage, { autoAlpha: 1 })
      gsap.set(calVoid, { opacity: 1 })
      gsap.set(calFrame, { opacity: 1, scale: 1 })
      gsap.set(calEdges, { scaleX: 0, scaleY: 0 })
      gsap.set(calCorners, { opacity: 0, scale: 0.72 })
      gsap.set(calTicks, { opacity: 0 })
      gsap.set(calAxes, { opacity: 0, scaleX: 0.25, scaleY: 0.25 })
      gsap.set(calOptic, { opacity: 0, scale: 0.7, rotation: -6 })
      gsap.set(calInnerGeom, { opacity: 0.3, scale: 0.9 })
      gsap.set(calCenterPip, { opacity: 0 })
      gsap.set(calComplete, { opacity: 0, scale: 0.96, letterSpacing: '0.28em' })
      gsap.set(calScanline, { top: '0%', yPercent: -50, opacity: 0 })
      gsap.set(calScanReveal, { clipPath: 'inset(0% 0% 100% 0%)' })
      gsap.set([bandTop, bandMid, bandLow], { opacity: 0, scale: 0.88 })
      gsap.set([readoutTop, readoutLow], { opacity: 0 })

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          handoffRef.current.phase = 'ready'
          if (isMountedRef.current) setPhase('ready')
          if (handoffRef.current.scrollProgress === 0) {
            globeRef.current?.setDriftEnabled(!handoffRef.current.reducedMotion)
          }
        },
      })

      introTlRef.current = tl
      handoffRef.current.timeline = tl
      handoffRef.current.phase = 'calibrating'
      setPhase('calibrating')
      setCalibrationSettled(false)
      syncGlobe()
      if (handoffRef.current.skipped)
        queueMicrotask(() => {
          if (introTlRef.current === tl) tl.progress(1)
        })

      // 0.00–0.65s: Frame corners, vernier ticks, central registration construct
      tl.to(calCorners, { opacity: 1, scale: 1, duration: 0.28, stagger: 0.04, ease: 'power3.out' }, 0)
      tl.to(calEdges, { scaleX: 1, scaleY: 1, duration: 0.42, ease: 'power2.out' }, 0.06)
      tl.to(calTicks, { opacity: 1, duration: 0.32, ease: 'power2.out' }, 0.16)
      tl.to(calAxes, { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.36, ease: 'power2.out' }, 0.18)
      tl.to(calOptic, { opacity: 1, scale: 1, rotation: 0, duration: 0.48, ease: 'power3.out' }, 0.08)
      tl.to(calCenterPip, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0.4)

      // 0.65–1.95s: Slow Signal Red horizontal scan line sweeps vertically
      tl.set(calScanline, { top: '0%', opacity: 1 }, TIMELINE_CONFIG.scanStart)
      tl.to(
        calScanline,
        { top: '100%', duration: TIMELINE_CONFIG.scanEnd - TIMELINE_CONFIG.scanStart, ease: 'none' },
        TIMELINE_CONFIG.scanStart,
      )
      tl.to(
        calScanReveal,
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: TIMELINE_CONFIG.scanEnd - TIMELINE_CONFIG.scanStart,
          ease: 'none',
        },
        TIMELINE_CONFIG.scanStart,
      )
      tl.to(readoutTop, { opacity: 1, duration: 0.22, stagger: 0.08, ease: 'power2.out' }, 0.6)
      tl.to(bandTop, { opacity: 1, scale: 1, duration: 0.22, stagger: 0.04, ease: 'power2.out' }, 0.72)
      tl.to(calInnerGeom, { opacity: 1, scale: 1, duration: 0.28, ease: 'power2.out' }, 1.04)
      tl.to(bandMid, { opacity: 1, scale: 1, duration: 0.22, stagger: 0.04, ease: 'power2.out' }, 1.08)
      tl.to(bandLow, { opacity: 1, scale: 1, duration: 0.22, stagger: 0.04, ease: 'power2.out' }, 1.38)
      tl.to(readoutLow, { opacity: 1, duration: 0.2, stagger: 0.06, ease: 'power2.out' }, 1.38)

      // 1.95–2.45s: Settle & CALIBRATION COMPLETE beat
      tl.to(calScanline, { opacity: 0, duration: 0.16, ease: 'power2.out' }, TIMELINE_CONFIG.settleStart)
      tl.call(
        () => {
          if (isMountedRef.current) setCalibrationSettled(true)
        },
        undefined,
        TIMELINE_CONFIG.settleStart,
      )
      tl.to(
        [calInnerGeom, calCenterPip],
        { opacity: 0.18, duration: 0.2, ease: 'power2.out' },
        TIMELINE_CONFIG.settleStart,
      )
      tl.to(
        calComplete,
        { opacity: 1, scale: 1, letterSpacing: '0.18em', duration: 0.26, ease: 'power3.out' },
        TIMELINE_CONFIG.settleStart + 0.06,
      )

      // 2.45–3.25s: Ring expands & dotted Earth appears
      tl.call(
        () => {
          handoffRef.current.phase = 'transitioning'
          if (isMountedRef.current) setPhase('transitioning')
        },
        undefined,
        TIMELINE_CONFIG.morphStart,
      )
      tl.to(
        calComplete,
        { opacity: 0, scale: 0.96, duration: 0.24, ease: 'power2.in' },
        TIMELINE_CONFIG.morphStart,
      )
      tl.to(
        [bandTop, bandMid, bandLow, calScanReveal, readoutTop, readoutLow, calTicks, calAxes],
        { opacity: 0, duration: 0.34, ease: 'power2.in' },
        TIMELINE_CONFIG.morphStart,
      )
      tl.to(
        calFrame,
        { scale: 0.88, opacity: 0, duration: 0.65, ease: 'power3.inOut' },
        TIMELINE_CONFIG.morphStart + 0.05,
      )
      tl.to(
        calOptic,
        { scale: morphScale, duration: 0.8, ease: 'power2.inOut' },
        TIMELINE_CONFIG.morphStart,
      )
      tl.to(calOptic, { opacity: 0, duration: 0.32, ease: 'power2.out' }, TIMELINE_CONFIG.morphStart + 0.56)
      tl.to(
        calVoid,
        { opacity: 0, duration: 0.62, ease: 'power2.inOut' },
        TIMELINE_CONFIG.morphStart + 0.14,
      )
      tl.set(calStage, { autoAlpha: 0 }, TIMELINE_CONFIG.morphEnd + 0.08)

      tl.to(
        cameraProxy,
        { reveal: 1, duration: 0.68, ease: 'power2.out', onUpdate: syncGlobe },
        TIMELINE_CONFIG.morphStart + 0.22,
      )
      tl.to(
        frameLines,
        { scaleX: 1, scaleY: 1, duration: 0.45, ease: 'power3.out' },
        TIMELINE_CONFIG.morphStart + 0.35,
      )
      tl.to(
        [topRail, bottomRail],
        { opacity: 1, duration: 0.38, ease: 'power2.out' },
        TIMELINE_CONFIG.morphStart + 0.46,
      )
      tl.to(
        finalHeaderStatus,
        { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' },
        TIMELINE_CONFIG.morphStart + 0.52,
      )

      // 3.25–5.00s: Rotate & approach India
      tl.to(
        cameraProxy,
        {
          lon: CAMERA_CONFIG.finalLonDeg,
          lat: CAMERA_CONFIG.finalLatDeg,
          diameter: CAMERA_CONFIG.finalDiameterFraction,
          duration: TIMELINE_CONFIG.approachEnd - TIMELINE_CONFIG.approachStart,
          ease: 'power3.inOut',
          onUpdate: syncGlobe,
        },
        TIMELINE_CONFIG.approachStart,
      )

      tl.to(heroEyebrow, { opacity: 1, x: 0, duration: 0.28, ease: 'power2.out' }, 4.34)
      tl.to(
        heroLines,
        { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 0.46, stagger: 0.08, ease: 'power3.out' },
        4.38,
      )
      tl.to(exploreWrap, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }, 4.62)

      return () => {
        tl.kill()
        globe.setDriftEnabled(false)
      }
    },
    {
      scope: stageRef,
      revertOnUpdate: true,
      dependencies: [globeReady, reducedMotion, applyFinalRestingFrame],
    },
  )

  useMasterTimeline(trackRef, handoffRef.current, globeReady, reducedMotion, applyScrollProgress)
  const handleSkip = useCallback(() => {
    handoffRef.current.skipped = true
    const tl = introTlRef.current
    if (tl) tl.progress(1)
    else applyFinalRestingFrame(!reducedMotion)
    requestAnimationFrame(() => exploreBtnRef.current?.focus({ preventScroll: true }))
  }, [applyFinalRestingFrame, reducedMotion])

  const handleSelectRecord = useCallback((index: number) => {
    handoffRef.current.scrollToRecord(index)
  }, [])

  const handleReplay = useCallback(() => {
    beyondRef.current?.pause()
    handoffRef.current.jump(0, true)
    requestAnimationFrame(() =>
      stageRef.current
        ?.querySelector<HTMLButtonElement>('.skip-floating,.explore-btn')
        ?.focus({ preventScroll: true }),
    )
    if (reducedMotion || !introTlRef.current) return
    scrollProgressRef.current = 0
    handoffRef.current.scrollProgress = 0
    handoffRef.current.m02Progress = 0
    handoffRef.current.m03Progress = 0
    handoffRef.current.m04Progress = 0
    handoffRef.current.activeRecordIndex = 0
    handoffRef.current.chapter = '00 / INITIALIZATION'
    handoffRef.current.indiaAnchor.markerActive = false
    setChapter('00 / INITIALIZATION')
    applyScrollProgress(0, true)
    globeRef.current?.setDriftEnabled(false)
    handoffRef.current.skipped = false
    handoffRef.current.phase = 'calibrating'
    setCalibrationSettled(false)
    setPhase('calibrating')
    introTlRef.current.restart()
  }, [reducedMotion, applyScrollProgress])

  const handleExplore = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('wafiq:explore-requested', {
        detail: { from: 'milestone-01', to: 'milestone-02', indiaAnchor: INDIA_HANDOFF_COORDS },
      }),
    )
  }, [])

  const isIntroActive = phase !== 'ready' && !reducedMotion
  const rendererLabel = rendererMode === 'webgl' ? 'WEBGL' : 'CANVAS FALLBACK'
  const interfaceStatus = globeReady && calibrationSettled ? 'READY' : 'INITIALIZING'
  const sessionStatus = !globeReady ? 'WAITING' : calibrationSettled ? 'READY' : 'INITIALIZING'

  return (
    <div
      className="scroll-track"
      style={{ height: 100 + TOTAL_SCROLL_VH + 'vh' }}
      ref={trackRef}
      data-active-chapter={chapter}
    >
      <section
        ref={stageRef}
        className={`opening-stage opening-phase-${phase}`}
        aria-label="Wafiq — An Unfinished Profile"
        data-opening-phase={phase}
        data-renderer-mode={rendererMode}
      >
        {/* Expanding geometric Snow White aperture driven by leader line & ScrollTrigger */}
        <div className="white-aperture" ref={apertureRef} data-white-aperture aria-hidden="true" />

        {/* Single shared WebGL/Canvas Dotted Earth (inverts cleanly inside aperture) */}
        <GlobeStage
          onControllerReady={handleGlobeReady}
          onModeChange={handleModeChange}
          onFrameSync={syncMarkerOverlay}
        />

        {/* Real Geographic India Marker + Segmented Ring + Leader Line */}
        {marker}
        {/* Desktop Subject Briefing Layer (revealed cleanly inside white aperture) */}

        <div
          className="subject-stage-layer"
          inert={chapter !== '01 / SUBJECT IDENTIFIED'}
          aria-hidden={chapter !== '01 / SUBJECT IDENTIFIED'}
        >
          <SubjectBriefing />
        </div>

        {/* Milestone 03 — Work Records Depth Carousel */}

        <WorkRecordsStage
          ref={recordsRef}
          onSelectRecord={handleSelectRecord}
          reducedMotion={reducedMotion}
        />

        {/* Milestone 04 — Beyond the Terminal, finite Liquid Drag */}
        <BeyondTerminalStage ref={beyondRef} reducedMotion={reducedMotion} />

        <OpenChannel
          ref={channelRef}
          reduce={reducedMotion}
          replay={handleReplay}
          webgl={rendererMode === 'webgl'}
        />
        {/* Milestone 01.2 Optical Calibration Entrance (untouched) */}
        <CalibrationLayer
          viewportLabel={viewportLabel}
          rendererLabel={rendererLabel}
          interfaceStatus={interfaceStatus}
          sessionStatus={sessionStatus}
        />

        {isIntroActive && (
          <button
            type="button"
            className="skip-floating"
            onClick={handleSkip}
            aria-label="Skip opening calibration and Earth reveal"
          >
            SKIP
          </button>
        )}

        <Hud chapter={chapter} replay={handleReplay} ready={phase === 'ready'} />
        {/* Opening resting heading (masks out cleanly as user scrolls into Milestone 02) */}
        <div
          className="hero-overlay"
          inert={chapter !== '00 / INITIALIZATION'}
          data-hero-block
          ref={heroOverlayRef}
        >
          <div className="hero-eyebrow" data-hero-eyebrow>
            <span className="hero-tick" aria-hidden="true" />
            <span>WAFIQ</span>
          </div>
          <h1 className="hero-title">
            <span className="hero-line-mask">
              <span className="hero-line" data-hero-line>
                AN UNFINISHED
              </span>
            </span>
            <span className="hero-line-mask">
              <span className="hero-line" data-hero-line>
                PROFILE
              </span>
            </span>
          </h1>
        </div>

        {/* Bottom briefing rail with real chapter progress line */}
        <footer className="bottom-rail" data-bottom-rail>
          <div className="bottom-progress-wrap" aria-hidden="true">
            <div className="bottom-progress-track">
              <div className="bottom-progress-fill" ref={progressFillRef} />
            </div>
          </div>

          <div
            className="explore-wrap"
            data-explore-wrap
            inert={chapter !== '00 / INITIALIZATION' || isIntroActive}
            ref={exploreWrapRef}
          >
            <button ref={exploreBtnRef} type="button" className="explore-btn" onClick={handleExplore}>
              <span className="explore-icon" aria-hidden="true">
                <ArrowDownIcon />
              </span>
              <span>SCROLL TO EXPLORE</span>
            </button>
          </div>
        </footer>

        <noscript>
          <div className="noscript-earth">
            <img src="./data/earth-fallback.svg" alt="Dotted Earth globe centered on India (79°E, 22°N)" />
            <p>WAFIQ — Cybersecurity student, Bengaluru, India. Full-stack Intern, NayakLabs.</p>
          </div>
        </noscript>
      </section>
    </div>
  )
}

function Hud({ chapter, replay, ready }: { chapter: ActiveChapter; replay: () => void; ready: boolean }) {
  return (
    <>
      <div className="viewport-frame" aria-hidden="true">
        {['tl', 'tr', 'bl', 'br'].map((c) => (
          <span key={c} className={'vf-corner vf-corner-' + c} />
        ))}
      </div>
      <header className="top-rail" data-top-rail>
        <span data-status-lookup>{chapter}</span>
        {ready && chapter !== '04 / OPEN CHANNEL' && (
          <button onClick={replay} className="ctrl-replay">
            ↺ REPLAY
          </button>
        )}
      </header>
    </>
  )
}
