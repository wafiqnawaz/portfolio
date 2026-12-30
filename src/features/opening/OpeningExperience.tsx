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
  BEYOND_SCROLL_CONFIG,
  CAMERA_CONFIG,
  CONTACT_VH,
  INDIA_HANDOFF_COORDS,
  RECORDS_SCROLL_CONFIG,
  SUBJECT_SCROLL_CONFIG,
  TIMELINE_CONFIG,
} from '../../config/briefing'
import { ArchiveStage, type ArchiveHandle } from '../archive/ArchiveStage'
import { WorkRecordsStage, type WorkRecordsHandle } from '../archive/WorkRecordsStage'
import { BeyondTerminalStage, type BeyondTerminalHandle } from '../beyond/BeyondTerminalStage'
import { GlobeStage } from '../globe/GlobeStage'
import { computeCameraDistance } from '../globe/globeMath'
import type { ApertureRect, GlobeController } from '../globe/globeScene'
import { SubjectBriefing, type SubjectBriefingHandle } from '../subject/SubjectBriefing'
import { createOpeningHandoff, type ActiveChapter, type OpeningPhase } from './handoff'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const M02_VH = SUBJECT_SCROLL_CONFIG.scrollSegmentVh
const M03_VH = RECORDS_SCROLL_CONFIG.scrollSegmentVh
const M04_VH = BEYOND_SCROLL_CONFIG.scrollSegmentVh
const TOTAL_SCROLL_VH = M02_VH + M03_VH + M04_VH + CONTACT_VH
const M04_END = 1 - CONTACT_VH / TOTAL_SCROLL_VH
const M02_END = M02_VH / TOTAL_SCROLL_VH
const M03_END = (M02_VH + M03_VH) / TOTAL_SCROLL_VH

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
  const progressFillRef = useRef<HTMLDivElement>(null)
  const heroOverlayRef = useRef<HTMLDivElement>(null)
  const exploreWrapRef = useRef<HTMLDivElement>(null)

  const [dockEntrance, setDockEntrance] = useState<DockEntrance>('form')
  const [reading, setReading] = useState(false)
  const [photoExpanded, setPhotoExpanded] = useState(false)
  useEffect(() => {
    const archive = stageRef.current!.querySelector<HTMLElement>('.archive')!
    const sync = () => setReading(archive.dataset.mode === 'reader' && !archive.inert)
    const observer = new MutationObserver(sync)
    observer.observe(archive, { attributeFilter: ['data-mode', 'inert'] })
    sync()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reading || photoExpanded) setDockEntrance('restore')
  }, [reading, photoExpanded])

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
    const p = instant ? Number(gp >= M02_END * 0.5) : clamp01(gp / M02_END) // local Milestone 02 progress [0..1]
    const m03 = clamp01((gp - M02_END) / (M03_END - M02_END)) // local Milestone 03 progress [0..1]
    const m04 = clamp01((gp - M03_END) / (M04_END - M03_END))
    const m05 = clamp01((gp - M04_END) / (1 - M04_END))
    const close = instant ? Number(m05 >= 0.22) : easeInOut(seg(m05, 0, 0.22))
    handoffRef.current.m05Progress = m05
    // Start the existing eclipse behind the shrinking print field.
    // Keep the original .55 reading hold and reduced-motion cut.
    const channel = instant ? m05 : .22 + (m05 - .15) * (.33 / .4)
    channelRef.current?.applyProgress(m05 >= .55 ? m05 : channel)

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
    const work = instant ? Number(m03 > 0.06) : m03
    const contracting = smooth(seg(work, 0.044, 0.104))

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
    const focus = workFocus(w, h, work)
    const departure = p >= 0.245 && p < 0.695
    const gathering = work >= 0.025 && work < 0.145
    const signal = frame && (departure || gathering) && signalRef.current
      ? signalRef.current(w, h, globe.mode === 'canvas-fallback', frame, p, work, focus)
      : null
    // Once the print covers the points, return the same draw call to the
    // faint, resting geography. On exit the print hands it back in reverse.
    const exposure = smooth(seg(p, 0.622, 0.695))
    const release = smooth(seg(work, 0.025, 0.046))
    const restingGlobe = reframeT * (1 - smooth(seg(work, 0.005, 0.025)))
    const opacity = gathering
      ? release * (1 - smooth(seg(work, 0.112, 0.145)))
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
    const cx = work > 0 ? focus.x : origin.x
    const cy = work > 0 ? focus.y : origin.y
    const rx = (work > 0 ? (1 - contracting) * 0.82 : t * 0.81) * Math.hypot(w, h)
    const ry = rx * (1 - 0.1 * Math.sin(t * Math.PI))
    const aperture: ApertureRect = {
      left: cx - rx, right: cx + rx, top: cy - ry, bottom: cy + ry, active: rx > 0,
    }
    const iris = `ellipse(${rx}px ${ry}px at ${cx}px ${cy}px)`
    if (seedRef.current) {
      const seed = smooth(seg(work, 0.072, 0.097)) * (1 - smooth(seg(work, 0.116, 0.14)))
      seedRef.current.style.opacity = String(seed)
      if (seed) {
        const scale = mix(1, focus.width / 440, focus.approach)
        seedRef.current.style.transform = `translate3d(${focus.x}px, ${focus.y}px, 0) scale(${scale})`
      }
    }
    if (apertureRef.current) {
      apertureRef.current.style.clipPath = iris
      apertureRef.current.style.opacity = t ? '1' : '0'
      apertureRef.current.style.visibility = aperture.active ? 'visible' : 'hidden'
    }
    if (work < 0.145 || globe.getState().opacity > 0)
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
    // Dark (M01) -> Light (M02) -> Dark (ReMi) -> Light (Archive and Interests)
    const invToLight = easeInOut(seg(p, 0.455, 0.52))
    const { archiveStart, archiveReady } = RECORDS_SCROLL_CONFIG
    const arrival = seg(m03, archiveStart, archiveReady)
    const archive = instant ? Number(arrival >= 0.5) : arrival
    handoffRef.current.archiveProgress = archive
    const archiveLight = smooth(seg(archive, 0.36, 0.44))
    const uiInv = clamp01(invToLight * (1 - contracting) + archiveLight * (1 - close))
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

    // The archive shares the former record travel with ReMi.
    const nextChapter: ActiveChapter =
      close > 0.45
        ? '05 / OPEN CHANNEL'
        : m04 >= BEYOND_SCROLL_CONFIG.entryStart
          ? '04 / BEYOND THE TERMINAL'
          : archive >= 0.4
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
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${gp.toFixed(4)})`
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
    if (frame && bounds) subjectRef.current?.applyProgress(p, work, subInteractive, frame, bounds)
    if (!subInteractive && globeParallaxRef.current) {
      globeParallaxRef.current.style.transform = ''
    }

    const exit = instant ? Number(m04 >= BEYOND_SCROLL_CONFIG.entryStart) : smooth(seg(m04, 0, BEYOND_SCROLL_CONFIG.entryEnd))
    recordsRef.current?.applyProgress(m03, smooth(seg(archive, 0, 0.54)), focus)
    archiveRef.current?.applyProgress(archive, exit, m04)
    beyondRef.current?.applyProgress(m04, close)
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
        aria-label="Wafiq — An Unfinished Profile"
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

        <WorkRecordsStage ref={recordsRef} reducedMotion={reducedMotion} />
        <ArchiveStage ref={archiveRef} reducedMotion={reducedMotion} />

        {/* Milestone 04 — Side Quests (infinite spatial photograph gallery) */}
        <BeyondTerminalStage
          ref={beyondRef}
          reducedMotion={reducedMotion}
          onExpandedChange={setPhotoExpanded}
        />

        <OpenChannel
          ref={channelRef}
          reduce={reducedMotion}
          replay={handleReplay}
          webgl={rendererMode === 'webgl'}
        />
        <Hud
          chapter={chapter}
          replay={handleReplay}
          skip={handleSkip}
          active={isIntroActive}
          blocked={photoExpanded}
        />
        <div
          className="hero-overlay"
          inert={chapter !== '00 / LOOK CLOSER' || isIntroActive}
          data-hero-block
          ref={heroOverlayRef}
        >
          <div className="hero-copy">
            <h1 className="hero-title" aria-label="Curious by default.">
              <span>CURIOUS</span>
              <span className="hero-stroke" data-fill="BY DEFAULT.">
                BY DEFAULT.
              </span>
            </h1>
            <p>Cybersecurity student · Full-stack intern</p>
          </div>
          <div className="explore-wrap" ref={exploreWrapRef}>
            <button ref={exploreBtnRef} className="explore-btn" onClick={handleExplore}>
              LOOK CLOSER{' '}
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M6 6L25 25M7 25H25V7" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
          <span className="experience-name">AN UNFINISHED PROFILE</span>
        </div>
        <footer hidden={chapter === '00 / LOOK CLOSER'} className="bottom-rail" aria-hidden="true">
          <div className="bottom-progress-track">
            <div className="bottom-progress-fill" ref={progressFillRef} />
          </div>
        </footer>

        <noscript>
          <div className="noscript-earth">
            <img src="./data/earth-fallback.svg" alt="Dotted Earth globe centered on India (79°E, 22°N)" />
            <p>WAFIQ — Cybersecurity student, Bengaluru, India. Full-stack Intern, NayakLabs.</p>
          </div>
        </noscript>
      </section>
      {!isIntroActive && !reading && !photoExpanded && (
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
  ['02 / WORK RECORDS', 'Work', M02_VH + M03_VH * RECORDS_SCROLL_CONFIG.workHold],
  ['03 / THE ARCHIVE', 'Archive', M02_VH + M03_VH * RECORDS_SCROLL_CONFIG.archiveHold],
  ['04 / BEYOND THE TERMINAL', 'Interests', M02_VH + M03_VH + M04_VH * 0.55],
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
      <header key={home ? 'home' : 'chapter'} className="top-rail" inert={blocked}>
        {home ? <span className="wordmark">WAFIQ</span> : <span>{chapter}</span>}
        {active ? (
          <button className="skip-floating" onClick={skip}>
            SKIP ↘
          </button>
        ) : (
          <div className="nav-controls">
            {home && (
              <button className="ctrl-replay" onClick={replay}>
                ↺ REPLAY
              </button>
            )}
          </div>
        )}
      </header>
    </>
  )
}
