import { createSignal, portraitFrame, smooth, workFocus } from '../globe/signal'
import { useIndiaOverlay } from './useIndiaOverlay'
import { clamp01, seg, easeOut, easeInOut, mix } from './motion'
import { OpenChannel, type ChannelHandle } from '../contact/OpenChannel'
import { LiquidDock } from './LiquidDock'
import type { DockEntrance } from './dockMotion'
import { useMasterTimeline } from './useMasterTimeline'
import { projectGeoToOrthoScreen, projectGeoToScreen } from '../globe/globeMath'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  CAMERA_CONFIG,
  INDIA_HANDOFF_COORDS,
  SUBJECT_SCROLL_CONFIG,
  TIMELINE_CONFIG,
  TIMELINE_VH,
} from '../../config/briefing'
import { HOME_COPY, SITE_IDENTITY } from '../../config/content'
import { ArchiveStage, type ArchiveHandle } from '../archive/ArchiveStage'
import { WorkRecordsStage, type WorkRecordsHandle } from '../archive/WorkRecordsStage'
import { BeyondTerminalStage, type BeyondTerminalHandle } from '../beyond/BeyondTerminalStage'
import { GlobeStage } from '../globe/GlobeStage'
import { computeCameraDistance } from '../globe/globeMath'
import type { ApertureRect, GlobeController } from '../globe/globeScene'
import { SubjectBriefing, type SubjectBriefingHandle } from '../subject/SubjectBriefing'
import { createOpeningHandoff, type ActiveChapter, type OpeningPhase } from './handoff'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const TOTAL_SCROLL_VH = TIMELINE_VH.total
const M02_VH = TIMELINE_VH.aboutStart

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
  const globeParallaxRef = useRef<HTMLDivElement>(null)
  const signalRef = useRef<ReturnType<typeof createSignal> | null>(null)
  const seedRef = useRef<HTMLDivElement>(null)
  const subjectRef = useRef<SubjectBriefingHandle>(null)
  const archiveRef = useRef<ArchiveHandle>(null)
  const recordsRef = useRef<WorkRecordsHandle>(null)
  const beyondRef = useRef<BeyondTerminalHandle>(null)
  const introTlRef = useRef<gsap.core.Timeline | null>(null)
  const exploreBtnRef = useRef<HTMLButtonElement>(null)
  const handoffRef = useRef(createOpeningHandoff())
  const isMountedRef = useRef(true)
  const scrollProgressRef = useRef(0)

  // Imperative DOM refs for zero-React-rerender scroll choreography
  const apertureRef = useRef<HTMLDivElement>(null)
  const heroOverlayRef = useRef<HTMLDivElement>(null)
  const exploreWrapRef = useRef<HTMLDivElement>(null)
  const awPlaneRef = useRef<HTMLDivElement>(null)
  const frostVeilRef = useRef<HTMLDivElement>(null)
  const anchorDotRef = useRef<HTMLDivElement>(null)
  const bridgeRef = useRef<HTMLDivElement>(null)
  const bridgeRotorRef = useRef<HTMLDivElement>(null)
  const bridgeImgRef = useRef<HTMLImageElement>(null)
  const bridgeSrcRef = useRef<string>('')

  const [dockEntrance, setDockEntrance] = useState<DockEntrance>('form')
  const [reading, setReading] = useState(false)
  const [photoExpanded, setPhotoExpanded] = useState(false)
  const [workLightboxOpen, setWorkLightboxOpen] = useState(false)
  useEffect(() => {
    const archive = stageRef.current!.querySelector<HTMLElement>('.archive')!
    const sync = () => setReading(archive.dataset.mode === 'reader' && !archive.inert)
    const observer = new MutationObserver(sync)
    observer.observe(archive, { attributeFilter: ['data-mode', 'inert'] })
    sync()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reading || photoExpanded || workLightboxOpen) setDockEntrance('restore')
  }, [reading, photoExpanded, workLightboxOpen])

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
      : 'initializing',
  )
  const [chapter, setChapter] = useState<ActiveChapter>('00 / LOOK CLOSER')
  const [rendererMode, setRendererMode] = useState<'webgl' | 'canvas-fallback'>('webgl')
  const { syncMarkerOverlay, marker } = useIndiaOverlay(scrollProgressRef, handoffRef)
  const applyScrollProgress = useCallback((globalRaw: number, instant = false) => {
    const gp = clamp01(globalRaw)
    if (!gp && handoffRef.current.phase !== 'ready') return
    const vh = gp * TOTAL_SCROLL_VH
    const p = instant
      ? Number(vh >= TIMELINE_VH.aboutStart * 0.5)
      : seg(vh, 0, TIMELINE_VH.aboutStart) // M02 [0..1], byte-identical 0..145vh
    const m03 = seg(vh, TIMELINE_VH.aboutStart, TIMELINE_VH.aboutStart + 360)
    const aw = seg(vh, TIMELINE_VH.aboutStart, TIMELINE_VH.workSettled) // About -> Work (68.4vh)
    const wa = seg(vh, TIMELINE_VH.workHoldEnd, TIMELINE_VH.workToArchiveEnd) // Work -> Archive (62vh)
    const ai = seg(vh, TIMELINE_VH.archiveHoldEnd, TIMELINE_VH.archiveToInterestsEnd) // Archive -> Interests (32vh)
    const ic = seg(vh, TIMELINE_VH.interestsHoldEnd, TIMELINE_VH.interestsToContactEnd) // Interests -> Contact (34vh)
    const m04 = ai > 0 ? (ic > 0 ? 1 : 0.25 + 0.75 * ai) : 0
    const m05 = ic
    handoffRef.current.m05Progress = m05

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
      heroOverlayRef.current.inert = p > 0.08
      heroOverlayRef.current.style.opacity = String(1 - headOut)
      heroOverlayRef.current.style.transform = `translateY(${(-headOut * 22).toFixed(1)}px)`
    }
    if (exploreWrapRef.current) {
      exploreWrapRef.current.inert = p > 0.08
      exploreWrapRef.current.style.pointerEvents = p > 0.08 ? 'none' : 'auto'
    }

    // Globe camera choreography (reverses cleanly across M02, hides behind archive in M03)
    const zoomT = smooth(seg(p, 0.135, 0.245))
    const reframeT = smooth(seg(p, 0.69, 0.895))
    const work = instant ? Number(aw >= 0.5) : m03
    const contracting = instant ? work : smooth(seg(aw, 0.14, 0.48))

    const diameterBase = mix(
      CAMERA_CONFIG.finalDiameterFraction,
      SUBJECT_SCROLL_CONFIG.tightDiameterFraction,
      zoomT,
    )
    const diameterFraction = mix(diameterBase, SUBJECT_SCROLL_CONFIG.settledDiameterFraction, reframeT)
    const latDeg = mix(CAMERA_CONFIG.finalLatDeg, SUBJECT_SCROLL_CONFIG.tightLatDeg, zoomT)
    const offsetXFraction = mix(
      CAMERA_CONFIG.heroOffset * (1 - zoomT),
      SUBJECT_SCROLL_CONFIG.settledOffsetXFraction,
      reframeT,
    )
    const w = stage.clientWidth, h = stage.clientHeight
    const bounds = subjectRef.current?.bounds()
    const frame = bounds && portraitFrame(bounds, w, h, p)
    // Keep the same sampled portrait intact through the inversion. Feed its
    // existing curl only once the departing type has cleared the left field.
    const curl = 0.048 + 0.057 * seg(aw, 0.36, 0.66)
    const focus = workFocus(w, h, curl)
    const departure = p >= 0.245 && p < 0.695
    const gathering = !instant && aw > 0.12 && aw < 0.66
    if (gathering && frame) frame.x -= w * 0.32 * smooth(seg(aw, 0.22, 0.51))
    const signal = frame && (departure || gathering) && signalRef.current
      ? signalRef.current(w, h, globe.mode === 'canvas-fallback', frame, p, gathering ? curl : 0, focus)
      : null
    // Once the print covers the points, return the same draw call to the
    // faint, resting geography. On exit the print hands it back in reverse.
    const exposure = smooth(seg(p, 0.622, 0.695))
    const release = smooth(seg(aw, 0.12, 0.25))
    const restingGlobe = reframeT * (1 - smooth(seg(work, 0.005, 0.025)))
    const opacity = gathering
      ? release * (1 - smooth(seg(aw, 0.42, 0.66)))
      : 1 - exposure + SUBJECT_SCROLL_CONFIG.settledGlobeOpacity * restingGlobe
    const gridOpacity = 1 - smooth(seg(p, 0.265, 0.46)) + reframeT * (1 - smooth(seg(work, 0, 0.025)))
    const t = smooth(seg(p, 0.265, 0.54))
    stage.toggleAttribute('data-iris-travel', (t > 0 && t < 1) || (contracting > 0 && contracting < 1))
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
    const cx = work > 0 ? -w * 0.35 : origin.x
    const cy = work > 0 ? h * 0.50 : origin.y
    const rx = work > 0
      ? contracting < 1 ? mix(Math.hypot(w - cx, cy), -cx, contracting) : 0
      : t * 0.81 * Math.hypot(w, h)
    const ry = rx * (1 - 0.1 * Math.sin(t * Math.PI))
    const aperture: ApertureRect = {
      left: cx - rx, right: cx + rx, top: cy - ry, bottom: cy + ry, active: rx > 0,
    }
    const iris = `ellipse(${rx}px ${ry}px at ${cx}px ${cy}px)`
    // Old wireframe seed replaced in V3.5 by the continuous optical registration dot (.work-anchor-dot).
    if (seedRef.current) seedRef.current.style.opacity = '0'
    if (apertureRef.current) {
      apertureRef.current.style.clipPath = iris
      apertureRef.current.style.opacity = t ? '1' : '0'
      apertureRef.current.style.visibility = aperture.active ? 'visible' : 'hidden'
    }
    if (aw < 0.66 || globe.getState().opacity > 0)
      globe.setState({
        lonDeg: CAMERA_CONFIG.finalLonDeg,
        latDeg,
        diameterFraction,
        reveal: 1,
        liquid: { time: TIMELINE_CONFIG.ready, amplitude: 0, visibility: 0 },
        offsetXFraction,
        opacity,
        signal,
        gridOpacity,
        aperture,
      })

    // Invert outer frame & HUD smoothly:
    // Dark (M01) -> Light (M02) -> Dark (ReMi) -> Light (Archive & Interests) -> Dark (Contact)
    const invToLight = easeInOut(seg(p, 0.455, 0.52))
    const archiveLight = instant ? Number(wa >= 0.5) : smooth(seg(wa, 0.32, 0.64))
    const toContactDark = instant ? Number(ic >= 0.5) : smooth(seg(ic, 0.14, 0.40))
    handoffRef.current.archiveProgress = wa
    const uiInv = clamp01(invToLight * (1 - contracting) + archiveLight * (1 - toContactDark))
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

    const nextChapter: ActiveChapter =
      ic >= 0.5
        ? '05 / OPEN CHANNEL'
        : ai >= 0.5
          ? '04 / BEYOND THE TERMINAL'
          : wa >= 0.55
            ? '03 / THE ARCHIVE'
            : work >= 0.115
              ? '02 / WORK RECORDS'
              : p >= 0.515
                ? '01 / SUBJECT IDENTIFIED'
                : '00 / LOOK CLOSER'
    if (handoffRef.current.chapter !== nextChapter) {
      handoffRef.current.chapter = nextChapter
      if (isMountedRef.current) setChapter(nextChapter)
    }

    const subLayer = stage.querySelector<HTMLElement>('.subject-stage-layer')
    const subVisible = p > 0.515 && work < 0.075
    const subInteractive = p >= 0.925 && work < 0.032
    if (subLayer) {
      subLayer.style.visibility = subVisible ? 'visible' : 'hidden'
      subLayer.style.opacity = subVisible ? '1' : '0'
      subLayer.style.clipPath = t < 1 ? iris : 'none'
      subLayer.style.pointerEvents = subInteractive ? 'auto' : 'none'
    }
    if (frame && bounds) subjectRef.current?.applyProgress(p, instant ? work : aw, subInteractive, frame, bounds)
    if (!subInteractive && globeParallaxRef.current) {
      globeParallaxRef.current.style.transform = ''
    }

    // Transition 01 (About -> Work): Signal Becomes Evidence
    // Transition 02 (Work -> Archive): A Real Product Becomes Material
    recordsRef.current?.applyProgress(aw, wa, instant)
    const columns = archiveRef.current?.applyProgress(wa, ai, instant) ?? []

    const arcAnchor = !instant && aw >= 0.14 && aw < 0.8 ? subjectRef.current?.getArcDotAnchor() : null
    const specRect = arcAnchor && recordsRef.current?.getSpecimenRect()
    const plane = awPlaneRef.current
    if (plane && specRect && arcAnchor && aw > 0.15 && aw < 0.8) {
      const adopt = smooth(seg(aw, 0.15, 0.57))
      const width = mix(32, specRect.width, adopt)
      const height = width / 1.6
      const left = mix(arcAnchor.x - 16, specRect.left, adopt)
      const top = mix(arcAnchor.y - 10, specRect.top, adopt)
      plane.style.display = 'block'
      plane.style.opacity = String(smooth(seg(aw, 0.15, 0.31)) * (1 - smooth(seg(aw, 0.52, 0.8))))
      plane.style.transform = `translate3d(${left}px,${top}px,0)`
      plane.style.width = `${width}px`
      plane.style.height = `${height}px`
      // Project the live selection through the very same window, leaving both rails still.
      stage.style.setProperty('--optical-pose',
        `translate3d(${left - specRect.left}px,${top - specRect.top}px,0) scale(${width / specRect.width})`)
    } else {
      if (plane) plane.style.display = 'none'
      stage.style.removeProperty('--optical-pose')
    }

    const dot = anchorDotRef.current
    if (dot) {
      const fromOrbit = aw >= 0.14 && aw < 0.8
      const toShelf = wa > 0 && wa < 0.8
      const tab = !instant && (fromOrbit || toShelf) ? recordsRef.current?.getAnchorTabRect() : null
      const start = fromOrbit ? arcAnchor : tab
      const end = toShelf && tab ? archiveRef.current?.getFirstTabAnchor() : tab
      if (start && end) {
        const local = fromOrbit ? aw : wa
        const travel = smooth(seg(local, fromOrbit ? 0.14 : 0.22, 0.72))
        const lift = Math.sin(travel * Math.PI) * (fromOrbit ? -28 : -42)
        const size = (fromOrbit ? mix(0.46, 0.66, travel) : 0.66) + 0.30 * Math.sin(travel * Math.PI)
        dot.style.display = 'block'
        dot.style.opacity = String((fromOrbit ? 1 : smooth(seg(wa, 0, 0.06))) * (1 - smooth(seg(local, 0.72, 0.8))))
        dot.style.transform = `translate3d(${mix(start.x, end.x, travel)}px,${mix(start.y, end.y, travel) + lift}px,0) scale(${size})`
      } else {
        dot.style.display = 'none'
      }
    }

    // Transition 03: Archive -> Interests directional frosted binder planes (replaces flat dissolve)
    beyondRef.current?.applyTransition(ai, ic, instant)
    const veil = frostVeilRef.current
    if (veil && !instant && ai > 0 && ai < 0.92 && columns.length) {
      veil.style.display = 'block'
      columns.forEach(({ left, top, width, height, lift, drift }, i) => {
        const strip = veil.children[i] as HTMLElement
        const rise = smooth(seg(ai, 0.02 + i * 0.06, 0.22 + i * 0.06))
        const y = top - lift * (top + height + 36)
        strip.style.width = `${width + 32}px`
        strip.style.height = `${height + 32}px`
        strip.style.opacity = String(rise * (1 - smooth(seg(lift, 0.62, 1))))
        strip.style.transform = `translate3d(${left - 16 + drift}px, ${y - 16}px, 0)`
        strip.style.setProperty('--glint', `${mix(-20, 120, lift)}%`)
      })
      // One sloping exposure across the staggered lower edges. A photograph
      // spanning two folders must never acquire a vertical cut at the gutter.
      const edge = mix(104, -4, smooth(seg(ai, 0.18, 0.92)))
      const angle = 180 + Math.atan(h * 0.46 / w) * 180 / Math.PI
      stage.style.setProperty('--gallery-mask',
        `linear-gradient(${angle}deg, transparent calc(${edge}% - 24px), black calc(${edge}% + 12px))`)
    } else {
      if (veil) veil.style.display = 'none'
      stage.style.removeProperty('--gallery-mask')
    }

    // Transition 04: Interests -> Contact shared last-print turn into FlipCard
    const bridgeDone = instant ? ic >= 0.5 : ic >= 0.95
    const turnT = smooth(seg(ic, 0.48, 0.87))
    channelRef.current?.applyTransition(ic, turnT, bridgeDone, instant)
    if (bridgeRef.current && bridgeRotorRef.current && bridgeImgRef.current) {
      const bridgeEl = bridgeRef.current
      const showBridge = !instant && ic > 0 && ic < 0.95
      const anchor = showBridge ? beyondRef.current?.getLastPrintAnchor() ?? null : null
      if (!showBridge || !anchor) {
        bridgeEl.style.display = 'none'
        beyondRef.current?.setBridgeActive(null)
      } else {
        beyondRef.current?.setBridgeActive(anchor.slotIndex)
        if (bridgeSrcRef.current !== anchor.image.src) {
          bridgeSrcRef.current = anchor.image.src
          bridgeImgRef.current.src = anchor.image.src
          bridgeImgRef.current.style.objectPosition = anchor.image.objectPosition ?? '50% 50%'
        }
        const liveCard = channelRef.current?.getCardRect()
        const fallbackW = Math.min(w * 0.44, h * 0.64, 650)
        const fallbackH = fallbackW / 1.6
        const destX = liveCard ? liveCard.left : (w - fallbackW) * 0.5
        const destY = liveCard ? liveCard.top : (h - fallbackH) * 0.5 + h * 0.025
        const destW = liveCard ? liveCard.width : fallbackW
        const destH = liveCard ? liveCard.height : fallbackH

        const moveT = smooth(seg(ic, 0.15, 0.65))
        const flatT = easeOut(seg(ic, 0, 0.45))
        const edgeSin = Math.sin(turnT * Math.PI)

        bridgeEl.style.display = 'block'
        bridgeEl.style.transform = `translate3d(${mix(anchor.left, destX, moveT)}px, ${mix(anchor.top, destY, moveT)}px, 0)`
        bridgeEl.style.width = `${mix(anchor.width, destW, moveT).toFixed(2)}px`
        bridgeEl.style.height = `${mix(anchor.height, destH, moveT).toFixed(2)}px`
        bridgeEl.style.setProperty('--bridge-radius', `${(turnT * 2).toFixed(2)}cqw`)
        bridgeEl.style.setProperty('--edge-catch', edgeSin.toFixed(3))
        const rx = mix(anchor.rotX, 0, flatT)
        const ry = mix(anchor.rotY, 0, flatT) + turnT * 180
        const z = mix(anchor.tz, 0, flatT)
        bridgeEl.style.perspective = `${mix(1600, 1150, flatT)}px`
        bridgeEl.style.perspectiveOrigin = `${mix(w / 2 - anchor.left, destW / 2, flatT)}px ${mix(h / 2 - anchor.top, destH / 2, flatT)}px`
        bridgeRotorRef.current.style.transform = `translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${mix(anchor.scale, 1, flatT)})`
        // Filtering a preserve-3d rotor flattens both faces into one bitmap.
        bridgeEl.style.setProperty('--print-light', String(1 - 0.24 * edgeSin))
        bridgeEl.style.setProperty('--print-shadow', String(0.54 * moveT))
      }
    }
  }, [])

  const handlePortraitReady = useCallback((img: HTMLImageElement) => {
    signalRef.current ??= createSignal(img)
    const state = handoffRef.current
    if (state.scrollProgress > 0) applyScrollProgress(state.scrollProgress, state.reducedMotion)
  }, [applyScrollProgress])

  const handleGlobeReady = useCallback(
    (controller: GlobeController) => {
      const previous = globeRef.current
      const handoff = handoffRef.current
      if (previous && previous !== controller) controller.setState(previous.getState())
      globeRef.current = controller
      handoffRef.current.globe = controller
      handoffRef.current.rendererMode = controller.mode
      setRendererMode(controller.mode)
      // A context loss can happen halfway through an iris. Reproject its center
      // for the orthographic canvas immediately, even if scrolling has stopped.
      if (previous && handoff.scrollProgress > 0) {
        applyScrollProgress(handoff.scrollProgress, handoff.reducedMotion)
      }
      setGlobeReady(true)
    },
    [applyScrollProgress],
  )

  const handleModeChange = useCallback((mode: 'webgl' | 'canvas-fallback') => {
    handoffRef.current.rendererMode = mode
    setRendererMode(mode)
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    handoffRef.current.stageElement = stageRef.current
    window.__WAFIQ_OPENING_HANDOFF__ = handoffRef.current

    const onResize = () => {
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

  useGSAP(
    () => {
      if (!globeReady) return
      const handoff = handoffRef.current
      const stage = stageRef.current!
      const clock = { seconds: 0 }
      const { morph, sphere, poster, ready } = TIMELINE_CONFIG
      const cameraEase = gsap.parseEase('power3.inOut')
      const draw = () => {
        const t = clock.seconds
        const phase: OpeningPhase =
          t >= ready ? 'ready' : t >= sphere ? 'globe' : t >= morph ? 'morph' : 'liquid'
        if (handoff.phase !== phase) {
          handoff.phase = phase
          setPhase(phase)
        }
        const travel = cameraEase(seg(t, sphere, poster))
        const settle = easeInOut(seg(t, 1.02, sphere))
        const emerge = easeOut(seg(t, 0, 0.4))
        const reveal = easeInOut(seg(t, morph, 2.36))
        const visibility = (0.28 + 0.72 * emerge) * (1 - easeInOut(seg(t, 1.78, 2.54)))
        stage.style.setProperty('--poster', String(easeOut(seg(t, 2.53, 3.06))))
        stage.style.setProperty('--fill', seg(t, 2.73, 3.16) * 100 + '%')
        stage.style.setProperty('--action', String(easeOut(seg(t, 2.8, ready))))
        if (handoff.scrollProgress > 0) return
        globeRef.current?.setState({
          lonDeg: mix(CAMERA_CONFIG.initialLonDeg, CAMERA_CONFIG.finalLonDeg, travel),
          latDeg: mix(CAMERA_CONFIG.initialLatDeg, CAMERA_CONFIG.finalLatDeg, travel),
          diameterFraction: mix(
            CAMERA_CONFIG.revealDiameterFraction,
            CAMERA_CONFIG.finalDiameterFraction,
            travel,
          ),
          offsetXFraction: CAMERA_CONFIG.heroOffset * travel,
          reveal,
          opacity: 1,
          signal: null,
          gridOpacity: 1,
          liquid: { time: t, amplitude: 0.145 * (1 - settle), visibility },
          aperture: { left: 0, top: 0, right: 0, bottom: 0, active: false },
        })
      }
      const finish = () => {
        handoff.releaseGlobeToIdle()
        try {
          sessionStorage.setItem('wafiq:orbital', 'seen')
        } catch {
          /* storage may be disabled */
        }
      }
      const tl = gsap
        .timeline({ paused: true, onUpdate: draw, onComplete: finish })
        .to(clock, { seconds: ready, duration: ready, ease: 'none' })
      handoff.timeline = introTlRef.current = tl
      let repeat = false
      try {
        repeat = sessionStorage.getItem('wafiq:orbital') === 'seen'
      } catch {
        /* first visit */
      }
      if (
        reducedMotion ||
        rendererMode === 'canvas-fallback' ||
        handoff.skipped ||
        window.scrollY > 0 ||
        handoff.phase === 'ready'
      ) {
        tl.progress(1)
      } else {
        draw()
        tl.timeScale(repeat ? 2.8 : 1).play()
      }
      const visibility = () => {
        if (document.hidden) tl.pause()
        else if (tl.progress() < 1) tl.resume()
      }
      document.addEventListener('visibilitychange', visibility)
      return () => {
        document.removeEventListener('visibilitychange', visibility)
        tl.kill()
        handoff.timeline = introTlRef.current = null
        globeRef.current?.setDriftEnabled(false)
      }
    },
    { scope: stageRef, revertOnUpdate: true, dependencies: [globeReady, reducedMotion, rendererMode] },
  )

  useMasterTimeline(trackRef, handoffRef.current, globeReady, reducedMotion, applyScrollProgress)
  const handleSkip = useCallback(() => {
    setDockEntrance('immediate')
    handoffRef.current.skipped = true
    introTlRef.current?.progress(1)
    requestAnimationFrame(() => exploreBtnRef.current?.focus({ preventScroll: true }))
  }, [])

  const handleGlobeParallax = useCallback((dx: number, dy: number) => {
    if (!globeParallaxRef.current) return
    globeParallaxRef.current.style.transform =
      Math.abs(dx) < 0.02 && Math.abs(dy) < 0.02
        ? ''
        : `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`
  }, [])

  const handleReplay = useCallback(() => {
    beyondRef.current?.pause()
    subjectRef.current?.resetInteraction()
    handoffRef.current.jump(0, true)
    requestAnimationFrame(() =>
      stageRef.current
        ?.querySelector<HTMLButtonElement>('.skip-floating,.explore-btn')
        ?.focus({ preventScroll: true }),
    )
    if (reducedMotion || rendererMode === 'canvas-fallback' || !introTlRef.current) return
    globeRef.current?.setDriftEnabled(false)
    setDockEntrance('form')
    handoffRef.current.skipped = false
    introTlRef.current.timeScale(1).restart(false, false)
  }, [reducedMotion, rendererMode])

  const handleExplore = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('wafiq:explore-requested', {
        detail: { from: 'milestone-01', to: 'milestone-02', indiaAnchor: INDIA_HANDOFF_COORDS },
      }),
    )
  }, [])

  const isIntroActive = phase !== 'ready' && !reducedMotion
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
        aria-label="Wafiq Nawaz — Software Engineering & Cybersecurity"
        data-opening-phase={phase}
        data-renderer-mode={rendererMode}
      >
        {/* Expanding geometric Snow White aperture driven by leader line & ScrollTrigger */}
        <div className="white-aperture" ref={apertureRef} data-white-aperture aria-hidden="true" />

        {/* Single shared WebGL/Canvas Dotted Earth (nested wrapper owns ±3px M02 pointer parallax) */}
        <div className="globe-parallax-layer" ref={globeParallaxRef} aria-hidden="true">
          <GlobeStage
            onControllerReady={handleGlobeReady}
            onModeChange={handleModeChange}
            onFrameSync={syncMarkerOverlay}
          />
        </div>

        {/* Real Geographic India Marker + Segmented Ring + Leader Line */}
        {marker}
        <div ref={seedRef} className="work-seed" aria-hidden="true" />
        {/* Desktop Subject Briefing Layer (revealed cleanly inside white aperture) */}

        <div
          className="subject-stage-layer"
          inert={chapter !== '01 / SUBJECT IDENTIFIED'}
          aria-hidden={chapter !== '01 / SUBJECT IDENTIFIED'}
        >
          <SubjectBriefing
            ref={subjectRef}
            reducedMotion={reducedMotion}
            onGlobeParallax={handleGlobeParallax}
            onPortraitReady={handlePortraitReady}
            preload={phase === 'ready'}
          />
        </div>

        <WorkRecordsStage
          ref={recordsRef}
          reducedMotion={reducedMotion}
          onLightboxChange={setWorkLightboxOpen}
        />
        <ArchiveStage ref={archiveRef} reducedMotion={reducedMotion} />

        {/* Milestone 04 — Side Quests (infinite spatial photograph gallery) */}
        <BeyondTerminalStage
          ref={beyondRef}
          reducedMotion={reducedMotion}
          onExpandedChange={setPhotoExpanded}
        />

        {/* Transition 01 only: optical frame adopting ReMi specimen geometry */}
        <div className="aw-optical-plane" ref={awPlaneRef} aria-hidden="true">
          <span className="aw-tick aw-tl" />
          <span className="aw-tick aw-tr" />
          <span className="aw-tick aw-bl" />
          <span className="aw-tick aw-br" />
        </div>

        {/* Shared Signal Red anchor dot (About -> Work active tab -> Archive Folder 01) */}
        <div className="work-anchor-dot" ref={anchorDotRef} aria-hidden="true" />

        {/* Transition 03 only: directional frosted column planes (Archive -> Interests) */}
        <div className="frosted-veil" ref={frostVeilRef} aria-hidden="true">
          <span className="frost-strip" />
          <span className="frost-strip" />
          <span className="frost-strip" />
          <span className="frost-strip" />
        </div>

        <OpenChannel
          ref={channelRef}
          reduce={reducedMotion}
          replay={handleReplay}
          webgl={rendererMode === 'webgl'}
        />

        {/* Transition 04 only: shared print turning into the Contact FlipCard */}
        <div className="last-print-bridge" ref={bridgeRef} aria-hidden="true">
          <div className="last-print-rotor" ref={bridgeRotorRef}>
            <div className="last-print-front">
              <img ref={bridgeImgRef} alt="" draggable={false} />
            </div>
          </div>
        </div>
        <Hud
          chapter={chapter}
          replay={handleReplay}
          skip={handleSkip}
          active={isIntroActive}
          blocked={photoExpanded || workLightboxOpen}
        />
        <div
          className="hero-overlay"
          inert={chapter !== '00 / LOOK CLOSER' || isIntroActive}
          data-hero-block
          ref={heroOverlayRef}
        >
          <div className="hero-copy">
            <h1 className="hero-title" aria-label={`${HOME_COPY.headlineLine1} ${HOME_COPY.headlineLine2}`}>
              <span>{HOME_COPY.headlineLine1}</span>
              <span className="hero-stroke" data-fill={HOME_COPY.headlineLine2}>
                {HOME_COPY.headlineLine2}
              </span>
            </h1>
            <p className="hero-lead">{HOME_COPY.supporting}</p>
            <p className="hero-identity">{HOME_COPY.identity}</p>
          </div>
          <div className="explore-wrap" ref={exploreWrapRef}>
            <button
              ref={exploreBtnRef}
              className="explore-btn"
              aria-label={HOME_COPY.ctaAriaLabel}
              onClick={handleExplore}
            >
              {HOME_COPY.ctaLabel}{' '}
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M6 6L25 25M7 25H25V7" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
          <span className="experience-name">{SITE_IDENTITY.subtitle}</span>
        </div>

        <noscript>
          <div className="noscript-earth">
            <img src="./data/earth-fallback.svg" alt="Dotted Earth globe centered on India (79°E, 22°N)" />
            <p>
              <strong>Wafiq Nawaz — Computer Science &amp; Cybersecurity.</strong> I study
              cybersecurity, build software and explore how systems work. BTech CSE
              (Cybersecurity), S-VYASA, Bengaluru. Full-stack intern at NayakLabs.
            </p>
            <p>
              Featured project:{' '}
              <a href="https://retailmind-six.vercel.app/">REMI / RetailMind live demo</a> ·{' '}
              <a href="https://github.com/wafiqnawaz/retailmind">Source code on GitHub</a>
            </p>
            <p>
              <a href="https://github.com/wafiqnawaz">GitHub</a> ·{' '}
              <a href="https://www.linkedin.com/in/wafiqnawaz/">LinkedIn</a> ·{' '}
              <a href="mailto:wafiqnawaz@outlook.com">wafiqnawaz@outlook.com</a>
            </p>
          </div>
        </noscript>
      </section>
      {!isIntroActive && !reading && !photoExpanded && !workLightboxOpen && (
        <LiquidDock
          chapter={chapter}
          entrance={dockEntrance}
          chapters={chapters}
          reduced={reducedMotion}
          jump={(vh) => handoffRef.current.jump((window.innerHeight * vh) / 100)}
        />
      )}
    </div>
  )
}

const chapters = [
  ['00 / LOOK CLOSER', 'Home', 0],
  ['01 / SUBJECT IDENTIFIED', 'About', M02_VH],
  ['02 / WORK RECORDS', 'Work', TIMELINE_VH.workSettled],
  ['03 / THE ARCHIVE', 'Archive', Math.round((TIMELINE_VH.workToArchiveEnd + TIMELINE_VH.archiveHoldEnd) / 2)],
  ['04 / BEYOND THE TERMINAL', 'Interests', Math.round((TIMELINE_VH.archiveToInterestsEnd + TIMELINE_VH.interestsHoldEnd) / 2)],
  ['05 / OPEN CHANNEL', 'Contact', TOTAL_SCROLL_VH],
] as const

function Hud({
  chapter,
  replay,
  skip,
  active,
  blocked,
}: {
  chapter: ActiveChapter
  replay: () => void
  skip: () => void
  active: boolean
  blocked: boolean
}) {
  const home = chapter === '00 / LOOK CLOSER'
  return (
    <>
      <div className="viewport-frame" aria-hidden="true">
        {['tl', 'tr', 'bl', 'br'].map((c) => (
          <span key={c} className={'vf-corner vf-corner-' + c} />
        ))}
      </div>
      {home && (
        <header className="top-rail" inert={blocked}>
          <span className="wordmark">{SITE_IDENTITY.name}</span>
          {active ? (
            <button className="skip-floating" onClick={skip}>
              SKIP ↘
            </button>
          ) : (
            <div className="nav-controls">
              <button className="ctrl-replay" onClick={replay}>
                ↺ REPLAY
              </button>
            </div>
          )}
        </header>
      )}
    </>
  )
}
