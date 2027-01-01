import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import gsap from 'gsap'
import { PRIMARY_PROJECT as project, type ProjectViewSpec } from '../../config/projects'
import { smooth } from '../globe/signal'
import { easeInOut, easeOut, mix, seg } from '../opening/motion'

export interface SpecimenRect {
  left: number
  top: number
  width: number
  height: number
}

export interface WorkRecordsHandle {
  applyProgress: (aw: number, wa: number, reduced: boolean) => void
  getSpecimenRect: () => SpecimenRect | null
  getAnchorTabRect: () => { x: number; y: number } | null
  isLightboxOpen: () => boolean
  closeLightbox: () => void
}

type Props = {
  reducedMotion: boolean
  onLightboxChange?: (open: boolean) => void
}

const VIEW_TRANSITION_S = 0.52

function computeRestingSpecimenRect(vw: number, vh: number): SpecimenRect {
  const width = Math.min(vw * 0.57, 1140, vh * 0.62 * 1.6)
  const height = width / 1.6
  const left = vw * 0.95 - width
  const top = vh * 0.5 - height * 0.5
  return { left, top, width, height }
}

export const WorkRecordsStage = forwardRef<WorkRecordsHandle, Props>(function WorkRecordsStage(
  { reducedMotion, onLightboxChange },
  ref,
) {
  const stage = useRef<HTMLElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const bridgeRef = useRef<HTMLDivElement>(null)
  const activeImgRef = useRef<HTMLImageElement>(null)
  const prevImgRef = useRef<HTMLImageElement>(null)
  const specimenBtnRef = useRef<HTMLButtonElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const lightboxTl = useRef<gsap.core.Timeline | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const [load, setLoad] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [prevView, setPrevView] = useState<{ view: ProjectViewSpec; dir: number } | null>(null)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [caseStudyOpen, setCaseStudyOpen] = useState(false)
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({})

  const interactiveRef = useRef(false)
  const loadRef = useRef(false)
  const lightboxOpenRef = useRef(false)
  const caseStudyOpenRef = useRef(false)
  const restoreFocusRef = useRef<HTMLButtonElement | null>(null)
  const caseStudyTriggerRef = useRef<HTMLButtonElement | null>(null)
  const caseStudyCloseRef = useRef<HTMLButtonElement | null>(null)
  const caseStudyDialogRef = useRef<HTMLDivElement>(null)
  const viewTlRef = useRef<gsap.core.Timeline | null>(null)
  const quickRefs = useRef<{
    tx?: gsap.QuickToFunc
    ty?: gsap.QuickToFunc
    rx?: gsap.QuickToFunc
    ry?: gsap.QuickToFunc
  }>({})

  const activeView = project.views[activeIndex] ?? project.views[0]

  useLayoutEffect(() => {
    lightboxOpenRef.current = lightboxOpen
  }, [lightboxOpen])

  useLayoutEffect(() => {
    caseStudyOpenRef.current = caseStudyOpen
  }, [caseStudyOpen])

  const closeCaseStudy = useCallback(() => {
    if (!caseStudyOpenRef.current) return
    caseStudyOpenRef.current = false
    setCaseStudyOpen(false)
    onLightboxChange?.(false)
  }, [onLightboxChange])

  const resetTilt = useCallback((immediate = false) => {
    const q = quickRefs.current
    q.tx?.(0)
    q.ty?.(0)
    q.rx?.(0)
    q.ry?.(0)
    if (immediate) {
      for (const fn of [q.tx, q.ty, q.rx, q.ry]) fn?.tween.progress(1)
    }
  }, [])

  const openCaseStudy = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactiveRef.current || caseStudyOpenRef.current || lightboxOpenRef.current) return
    caseStudyTriggerRef.current = event.currentTarget
    resetTilt(true)
    caseStudyOpenRef.current = true
    setCaseStudyOpen(true)
    onLightboxChange?.(true)
  }, [onLightboxChange, resetTilt])

  const finishLightbox = useCallback(() => {
    if (!lightboxOpenRef.current) return
    lightboxOpenRef.current = false
    setLightboxOpen(false)
    onLightboxChange?.(false)
  }, [onLightboxChange])

  const closeLightbox = useCallback(() => {
    const tl = lightboxTl.current
    if (!interactiveRef.current || !tl || !tl.progress()) finishLightbox()
    else tl.timeScale(0.42 / 0.32).reverse()
  }, [finishLightbox])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const source = specimenBtnRef.current
    if (!lightboxOpen || reducedMotion || !dialog || !source) return
    const media = dialog.querySelector<HTMLElement>('.remi-lightbox-media')!
    const start = source.getBoundingClientRect()
    const end = media.getBoundingClientRect()
    const tl = gsap.timeline({ onReverseComplete: finishLightbox })
    tl.from(media, {
      transformOrigin: 'top left', x: start.left - end.left, y: start.top - end.top,
      scaleX: start.width / end.width, scaleY: start.height / end.height,
      duration: 0.42, ease: 'power3.inOut',
    }, 0)
    tl.from(dialog.querySelector('.remi-lightbox-backdrop'), { opacity: 0, duration: 0.34 }, 0)
    tl.from(dialog.querySelectorAll('.remi-lightbox-bar, .remi-lightbox-desc'),
      { opacity: 0, duration: 0.18 }, 0.24)
    lightboxTl.current = tl
    return () => {
      tl.revert()
      lightboxTl.current = null
    }
  }, [lightboxOpen, reducedMotion, finishLightbox])

  const openLightbox = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactiveRef.current || lightboxOpenRef.current) return
    restoreFocusRef.current = event.currentTarget
    resetTilt(true)
    lightboxOpenRef.current = true
    setLightboxOpen(true)
    onLightboxChange?.(true)
  }, [onLightboxChange, resetTilt])

  // Return to the control that opened the viewer after React removes inert.
  useEffect(() => {
    if (lightboxOpen) {
      closeBtnRef.current?.focus({ preventScroll: true })
      return
    }
    if (restoreFocusRef.current) {
      if (interactiveRef.current) restoreFocusRef.current.focus({ preventScroll: true })
      restoreFocusRef.current = null
    }
  }, [lightboxOpen])

  useEffect(() => {
    if (caseStudyOpen) {
      caseStudyCloseRef.current?.focus({ preventScroll: true })
      return
    }
    if (caseStudyTriggerRef.current) {
      if (interactiveRef.current) caseStudyTriggerRef.current.focus({ preventScroll: true })
      caseStudyTriggerRef.current = null
    }
  }, [caseStudyOpen])

  useEffect(() => {
    if (!caseStudyOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeCaseStudy()
      } else if (e.key === 'Tab' && caseStudyDialogRef.current) {
        const focusables = caseStudyDialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [caseStudyOpen, closeCaseStudy])

  // Keyboard trap + Escape dismissal inside lightbox.
  useEffect(() => {
    if (!lightboxOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeLightbox()
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [lightboxOpen, closeLightbox])

  // Bounded pointer tilt & depth offset (max 10px, max ±2.5deg) strictly on specimen plane.
  useEffect(() => {
    const tilt = tiltRef.current
    if (!tilt) return
    const q = quickRefs.current
    q.tx = gsap.quickTo(tilt, 'x', { duration: 0.55, ease: 'power3.out' })
    q.ty = gsap.quickTo(tilt, 'y', { duration: 0.55, ease: 'power3.out' })
    q.rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.55, ease: 'power3.out' })
    q.ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.55, ease: 'power3.out' })
    return () => {
      for (const fn of [q.tx, q.ty, q.rx, q.ry]) fn?.tween.kill()
      viewTlRef.current?.kill()
    }
  }, [])

  const selectView = useCallback(
    (nextIdx: number) => {
      if (nextIdx === activeIndex || nextIdx < 0 || nextIdx >= project.views.length) return
      viewTlRef.current?.kill()
      if (!reducedMotion) {
        setPrevView({ view: project.views[activeIndex], dir: nextIdx > activeIndex ? 1 : -1 })
      } else {
        setPrevView(null)
      }
      setActiveIndex(nextIdx)
    },
    [activeIndex, reducedMotion],
  )

  useLayoutEffect(() => {
    const indicator = indicatorRef.current!
    const tab = tabRefs.current[activeIndex]!
    const align = () => {
      if (!tab.offsetWidth) return
      indicator.style.width = `${tab.offsetWidth}px`
      indicator.style.transform = `translateX(${tab.offsetLeft}px)`
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(tab.parentElement!)
    return () => observer.disconnect()
  }, [activeIndex])

  // Shared-plane GSAP transition inside the single specimen frame (520ms power3.inOut).
  useLayoutEffect(() => {
    const incoming = activeImgRef.current
    const outgoing = prevImgRef.current
    if (!prevView || reducedMotion || !incoming || !outgoing) {
      if (incoming) gsap.set(incoming, { clearProps: 'transform,clipPath' })
      return
    }
    const dir = prevView.dir
    viewTlRef.current?.kill()
    // Keep the previous print opaque until the advancing edge has crossed it.
    const tl = gsap.timeline({
      onComplete: () => {
        viewTlRef.current = null
        setPrevView(null)
        gsap.set(incoming, { clearProps: 'transform,clipPath' })
      },
    })
    tl.fromTo(incoming, {
      clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
      scale: 1.022,
    }, {
      clipPath: 'inset(0 0% 0 0%)', scale: 1, duration: VIEW_TRANSITION_S, ease: 'power3.inOut',
    })
    viewTlRef.current = tl
  }, [activeIndex, prevView, reducedMotion])

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const n = project.views.length
    let target = -1
    if (e.key === 'ArrowRight') target = (idx + 1) % n
    else if (e.key === 'ArrowLeft') target = (idx - 1 + n) % n
    else if (e.key === 'Home') target = 0
    else if (e.key === 'End') target = n - 1
    if (target >= 0) {
      e.preventDefault()
      selectView(target)
      tabRefs.current[target]?.focus({ preventScroll: true })
    }
  }

  const handleSpecimenPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactiveRef.current || reducedMotion || lightboxOpenRef.current || e.pointerType === 'touch') return
      const rect = e.currentTarget.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1))
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1))
      const q = quickRefs.current
      q.tx?.(nx * 10)
      q.ty?.(ny * 8)
      q.ry?.(nx * 2.5)
      q.rx?.(-ny * 2.5)
    },
    [reducedMotion],
  )

  const handleSpecimenPointerLeave = useCallback(() => {
    if (!reducedMotion) resetTilt()
  }, [reducedMotion, resetTilt])

  useImperativeHandle(
    ref,
    () => ({
      applyProgress(awRaw, waRaw, reduced) {
        const root = stage.current!
        const aw = reduced || reducedMotion ? Number(awRaw >= 0.5) : awRaw
        const wa = reduced || reducedMotion ? Number(waRaw >= 0.5) : waRaw
        const show = aw > 0.08 && wa < 0.96
        const canInteract = aw >= 0.96 && wa <= 0.02

        if (aw > 0 && !loadRef.current) {
          loadRef.current = true
          setLoad(true)
        }
        if (interactiveRef.current !== canInteract) {
          interactiveRef.current = canInteract
          setEnabled(canInteract)
          if (!canInteract) {
            resetTilt(true)
            if (lightboxOpenRef.current) closeLightbox()
            if (caseStudyOpenRef.current) closeCaseStudy()
          }
        }

        root.style.visibility = show ? 'visible' : 'hidden'
        root.style.display = show ? 'block' : 'none'
        if (!show) return

        // The stage aperture behind the signal supplies Polar Night.
        root.style.backgroundColor = 'transparent'
        root.style.setProperty('--pip', String(smooth(seg(aw, 0.72, 0.8)) * (1 - smooth(seg(wa, 0, 0.06)))))
        const copyIn = reduced || reducedMotion ? aw : easeOut(seg(aw, 0.70, 1))
        const copyOut = reduced || reducedMotion ? wa : easeInOut(seg(wa, 0, 0.24))
        const ink = copyIn * (1 - copyOut)
        root.style.setProperty('--ink', ink.toFixed(3))
        root.style.setProperty('--copy-shift', `${((1 - copyIn) * 18 - copyOut * 16).toFixed(2)}px`)

        const specIn = easeOut(seg(aw, 0.30, 0.80))
        const matT = smooth(seg(wa, 0.18, 0.64))
        const vw = root.clientWidth || window.innerWidth
        const vh = root.clientHeight || window.innerHeight
        const rest = computeRestingSpecimenRect(vw, vh)

        const shelfH = Math.min(vw * 0.268, vh * 0.45)
        const shelfW = vw * 0.9
        const shelfLeft = vw * 0.05
        const shelfTop = vh * 0.88 - shelfH

        const slot = slotRef.current!
        const x = mix(rest.left, shelfLeft, matT)
        const y = mix(rest.top, shelfTop, matT)
        slot.style.transform = `translate3d(${x}px, ${y}px, 0)`
        slot.style.width = `${mix(rest.width, shelfW, matT).toFixed(2)}px`
        slot.style.height = `${mix(rest.height, shelfH, matT).toFixed(2)}px`
        slot.style.borderRadius = `${(matT * 8).toFixed(2)}px`
        slot.style.opacity = String(specIn * (1 - smooth(seg(wa, 0.60, 0.82))))
        slot.style.setProperty('--depth', String(Math.sin(Math.PI * matT)))
        slot.style.setProperty('--frost', String(matT))
        slot.style.setProperty('--sheen', `${mix(-30, 130, matT)}%`)

        // Open the light field out of the paper edges, behind the live print.
        const spread = smooth(seg(wa, 0.29, 0.68))
        const cx = mix(rest.left + rest.width / 2, vw / 2, matT)
        const cy = mix(vh / 2, shelfTop + shelfH / 2, matT)
        root.style.setProperty('--field', `radial-gradient(ellipse ${mix(29, 139, spread)}% ${mix(22, 132, spread)}% at ${cx}px ${cy}px, var(--snow-white) ${spread * 72}%, transparent 100%)`)
        root.style.setProperty('--field-alpha', String(smooth(seg(wa, 0.30, 0.56))))
        const surface = surfaceRef.current!
        surface.style.filter = matT > 0
          ? `saturate(${mix(1, 0.12, matT)}) blur(${matT * 0.85}px)` : 'none'
        const bridge = bridgeRef.current!
        bridge.style.opacity = String(matT)
        root.toggleAttribute('data-splitting', wa > 0.49)
        slot.style.setProperty('--split', String(smooth(seg(wa, 0.49, 0.72))))
      },
      getSpecimenRect() {
        const vw = stage.current?.clientWidth || window.innerWidth
        const vh = stage.current?.clientHeight || window.innerHeight
        return computeRestingSpecimenRect(vw, vh)
      },
      getAnchorTabRect() {
        const root = stage.current
        if (!root) return null
        const vw = root.clientWidth || window.innerWidth
        const vh = root.clientHeight || window.innerHeight
        const rest = computeRestingSpecimenRect(vw, vh)
        const el = root.querySelector<HTMLElement>('.remi-tab[aria-selected="true"] .remi-tab-dot')
        if (el) {
          const r = el.getBoundingClientRect()
          const slot = slotRef.current!.getBoundingClientRect()
          if (r.width) return {
            x: rest.left + r.left - slot.left + r.width / 2,
            y: rest.top + r.top - slot.top + r.height / 2,
          }
        }
        return { x: rest.left + 12, y: rest.top - 24 }
      },
      isLightboxOpen: () => lightboxOpenRef.current,
      closeLightbox,
    }),
    [closeCaseStudy, closeLightbox, reducedMotion, resetTilt],
  )

  const anyModalOpen = lightboxOpen || caseStudyOpen

  return (
    <section
      className="records"
      data-records-stage
      data-lightbox={lightboxOpen ? 'open' : caseStudyOpen ? 'case-study' : 'closed'}
      ref={stage}
      aria-label="Work records"
      inert={!enabled}
      aria-hidden={!enabled}
    >
      {/* Left editorial column — strictly outside pointer transform tree */}
      <article className="work-copy remi" inert={anyModalOpen}>
        <div className="work-eyebrow">
          {project.type} · {project.status}
        </div>
        <h2>
          {project.headlineLine1}
          <br />
          {project.headlineLine2}
        </h2>
        <p>{project.overview}</p>
        <p className="work-tech">{project.technical}</p>
        <p className="work-question">{project.question}</p>
        <p className="work-demo-note">{project.datasetNote}</p>
        <div className="work-ctas">
          {project.demoLink && (
            <a
              className="work-cta-primary"
              href={project.demoLink.url}
              aria-label={project.demoLink.ariaLabel}
              target="_blank"
              rel="noopener noreferrer"
            >
              {project.demoLink.label} ↗
            </a>
          )}
          <a
            className="work-cta-secondary"
            href={project.repoLink.url}
            aria-label={project.repoLink.ariaLabel}
            target="_blank"
            rel="noopener noreferrer"
          >
            {project.repoLink.label} ↗
          </a>
          <button
            type="button"
            className="work-cta-secondary"
            onClick={openCaseStudy}
            aria-label={`Read full case study for ${project.title}`}
          >
            CASE STUDY
          </button>
        </div>
      </article>

      {/* Right dominant physical product specimen (55.8–57% width across desktop viewports) */}
      <div className="remi-specimen-slot" ref={slotRef} inert={anyModalOpen}>
        <div className="remi-tab-rail">
          <div className="remi-tabs" role="tablist" aria-label="ReMi product views">
            <span className="remi-indicator" aria-hidden="true" ref={indicatorRef} />
            {project.views.map((view, idx) => {
              const selected = idx === activeIndex
              return (
                <button
                  key={view.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el
                  }}
                  type="button"
                  role="tab"
                  id={`remi-tab-${view.id}`}
                  aria-selected={selected}
                  aria-controls="remi-panel"
                  tabIndex={selected ? 0 : -1}
                  className="remi-tab"
                  onClick={() => selectView(idx)}
                  onKeyDown={(e) => onTabKeyDown(e, idx)}
                >
                  <span className="remi-tab-dot" aria-hidden="true" />
                  <span>{view.tabLabel}</span>
                </button>
              )
            })}
          </div>
          <span className="remi-evidence-badge">{activeView.evidenceBadge}</span>
        </div>

        <div
          className="remi-specimen-frame"
          role="tabpanel"
          id="remi-panel"
          aria-labelledby={`remi-tab-${activeView.id}`}
          aria-describedby="remi-caption"
          onPointerMove={handleSpecimenPointerMove}
          onPointerLeave={handleSpecimenPointerLeave}
        >
          <div className="remi-specimen-tilt" ref={tiltRef}>
            <button
              ref={specimenBtnRef}
              type="button"
              className="remi-specimen-btn"
              onClick={openLightbox}
              aria-label={`Expand ${project.title} — ${activeView.tabLabel} screenshot`}
            >
              <div className="remi-specimen-surface" ref={surfaceRef}>
                {load && prevView && !failedIds[prevView.view.id] && (
                  <img
                    ref={prevImgRef}
                    className="remi-shot remi-shot-prev"
                    src={prevView.view.src}
                    width={prevView.view.width}
                    height={prevView.view.height}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    style={{ objectPosition: prevView.view.objectPosition ?? '50% 0%' }}
                  />
                )}
                {load && !failedIds[activeView.id] ? (
                  <img
                    ref={activeImgRef}
                    className="remi-shot remi-shot-active"
                    src={activeView.src}
                    width={activeView.width}
                    height={activeView.height}
                    alt={activeView.alt}
                    draggable={false}
                    decoding="async"
                    style={{ objectPosition: activeView.objectPosition ?? '50% 0%' }}
                    onError={() =>
                      setFailedIds((prev) =>
                        prev[activeView.id] ? prev : { ...prev, [activeView.id]: true },
                      )
                    }
                  />
                ) : load && failedIds[activeView.id] ? (
                  <span className="remi-shot-fallback">
                    <strong>{activeView.tabLabel}</strong>
                    <span>{activeView.shortCaption}</span>
                  </span>
                ) : null}
              </div>
            </button>
            {/* Moving reflection on the selected print during the shelf handoff */}
            <div className="work-frosted-bridge" ref={bridgeRef} aria-hidden="true" />
          </div>
        </div>

        <div className="remi-caption-rail">
          <p id="remi-caption" aria-live="polite" aria-atomic="true">{activeView.shortCaption}</p>
          <button
            type="button"
            className="remi-inspect-btn"
            onClick={openLightbox}
            aria-label={`Inspect enlarged ${project.title} — ${activeView.tabLabel} screenshot`}
          >
            Inspect full view ↗
          </button>
        </div>
      </div>

      {/* Accessible full-view lightbox (no embedded app, no backend calls) */}
      {lightboxOpen && (
        <div
          ref={dialogRef}
          className="remi-lightbox"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remi-lightbox-title"
          aria-describedby="remi-lightbox-desc"
        >
          <div className="remi-lightbox-backdrop" aria-hidden="true" onClick={closeLightbox} />
          <div className="remi-lightbox-content">
            <div className="remi-lightbox-bar">
              <div>
                <span className="remi-lightbox-badge">{activeView.evidenceBadge}</span>
                <h3 id="remi-lightbox-title">
                  {project.title} — {activeView.tabLabel}
                </h3>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="remi-lightbox-close"
                onClick={closeLightbox}
                aria-label="Close enlarged screenshot"
              >
                <span aria-hidden="true">×</span>
                <span>Close</span>
              </button>
            </div>
            <div className="remi-lightbox-media">
              {!failedIds[activeView.id] ? (
                <img
                  src={activeView.src}
                  width={activeView.width}
                  height={activeView.height}
                  alt={activeView.alt}
                  draggable={false}
                />
              ) : (
                <div className="remi-shot-fallback">
                  <strong>{activeView.tabLabel}</strong>
                  <span>{activeView.shortCaption}</span>
                </div>
              )}
            </div>
            <p id="remi-lightbox-desc" className="remi-lightbox-desc">
              {activeView.shortCaption} {project.datasetNote}
            </p>
          </div>
        </div>
      )}

      {/* Accessible factual case study sheet (verified published demo only) */}
      {caseStudyOpen && (
        <div
          ref={caseStudyDialogRef}
          className="remi-lightbox remi-case-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remi-case-title"
        >
          <div className="remi-lightbox-backdrop" aria-hidden="true" onClick={closeCaseStudy} />
          <div className="remi-case-sheet" data-lenis-prevent>
            <div className="remi-lightbox-bar">
              <div>
                <span className="remi-lightbox-badge">CASE STUDY · PUBLISHED DEMO</span>
                <h3 id="remi-case-title">{project.title}</h3>
              </div>
              <button
                ref={caseStudyCloseRef}
                type="button"
                className="remi-lightbox-close"
                onClick={closeCaseStudy}
                aria-label="Close REMI case study"
              >
                <span aria-hidden="true">×</span>
                <span>Close</span>
              </button>
            </div>

            <div className="remi-case-grid">
              <div className="remi-case-block">
                <h4>Problem</h4>
                <p>{project.caseStudy.problem}</p>
              </div>
              <div className="remi-case-block">
                <h4>Architecture</h4>
                <p>{project.caseStudy.architecture}</p>
              </div>
              <div className="remi-case-block">
                <h4>Capabilities in the public demo</h4>
                <ul>
                  {project.caseStudy.features.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="remi-case-block">
                <h4>Engineering challenges &amp; limitations</h4>
                <ul>
                  {project.caseStudy.challenges.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="remi-case-block">
              <h4>Verified tech stack</h4>
              <p className="remi-case-stack">{project.caseStudy.stack.join(' · ')}</p>
            </div>

            <p className="remi-case-disclosure">{project.caseStudy.demoDisclosure}</p>

            <div className="work-ctas remi-case-links">
              {project.demoLink && (
                <a
                  className="work-cta-primary"
                  href={project.demoLink.url}
                  aria-label={project.demoLink.ariaLabel}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {project.demoLink.label} ↗
                </a>
              )}
              <a
                className="work-cta-secondary"
                href={project.repoLink.url}
                aria-label={project.repoLink.ariaLabel}
                target="_blank"
                rel="noopener noreferrer"
              >
                {project.repoLink.label} ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  )
})
