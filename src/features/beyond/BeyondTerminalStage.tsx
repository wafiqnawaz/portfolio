import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import gsap from 'gsap'
import { BEYOND_SCROLL_CONFIG as CFG } from '../../config/briefing'
import { INTEREST_IMAGES, SIDE_QUESTS_COPY, type InterestImage } from '../../config/interests'
import {
  buildGalleryLayout,
  createInfiniteGallery,
  type GalleryController,
  type GalleryLayout,
  type SlotSnapshot,
} from './infiniteGallery'

import { smooth } from '../globe/signal'
import { mix, seg } from '../opening/motion'

export interface LastPrintAnchor {
  image: InterestImage
  slotIndex: number
  left: number
  top: number
  width: number
  height: number
  rotX: number
  rotY: number
  tz: number
  scale: number
}

export interface BeyondTerminalHandle {
  applyTransition: (ai: number, ic: number, reduced: boolean) => void
  getLastPrintAnchor: () => LastPrintAnchor | null
  setBridgeActive: (slotIndex: number | null) => void
  pause: () => void
  isExpanded: () => boolean
}

interface ExpandedState {
  image: InterestImage
  slotIndex: number
  phase: 'opening' | 'open' | 'closing'
}

function computeExpandedRect(image: InterestImage, vw: number, vh: number) {
  const gutter = Math.min(68, vw * .04)
  const storyWidth = Math.min(424, vw * .29)
  const ratio = image.width / image.height
  const width = Math.min(vw * .90 - storyWidth - gutter, vh * .82 * ratio)
  const height = width / ratio
  // Centre the actual print and its copy together, including narrow portraits.
  const left = (vw - width - gutter - storyWidth) / 2
  return { left, top: (vh - height) / 2, width, height, gutter, storyWidth }
}

// The wall and the dialog share a perspective origin. Reuse the tile's
// pre-projection box so the flight never applies the lens twice.
function sourcePose(s: SlotSnapshot) {
  return {
    left: s.left, top: s.top, width: s.width, height: s.height,
    rotationX: s.rotX, rotationY: s.rotY, z: s.tz, scale: s.scale,
    autoRound: false,
  }
}

export const BeyondTerminalStage = forwardRef<
  BeyondTerminalHandle,
  { reducedMotion: boolean; onExpandedChange?: (expanded: boolean) => void }
>(function BeyondTerminalStage({ reducedMotion, onExpandedChange }, ref) {
  const rootRef = useRef<HTMLElement>(null)
  const wallRef = useRef<HTMLDivElement>(null)
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([])
  const bandRefs = useRef<(HTMLDivElement | null)[]>([])
  const veilRef = useRef<HTMLDivElement>(null)
  const flightRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  const galleryRef = useRef<GalleryController | null>(null)
  const flightTlRef = useRef<gsap.core.Timeline | null>(null)
  const savedCameraRef = useRef<{ x: number; y: number } | null>(null)
  const openSnapshotRef = useRef<SlotSnapshot | null>(null)
  const restoreFocusSlotRef = useRef<number | null>(null)
  const expandedRef = useRef<ExpandedState | null>(null)
  const shownRef = useRef(false)
  const loadedRef = useRef(false)
  const transitionFrozenRef = useRef(false)
  const anchorSlotRef = useRef<number | null>(null)

  const [loaded, setLoaded] = useState(false)
  const [shown, setShown] = useState(false)
  const [viewport, setViewport] = useState(() => ({
    w: typeof window === 'undefined' ? 1440 : window.innerWidth,
    h: typeof window === 'undefined' ? 900 : window.innerHeight,
  }))
  const [expanded, setExpanded] = useState<ExpandedState | null>(null)
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({})

  const layout: GalleryLayout = useMemo(
    () => buildGalleryLayout(INTEREST_IMAGES, viewport.w, viewport.h),
    [viewport.w, viewport.h],
  )

  useLayoutEffect(() => { expandedRef.current = expanded }, [expanded])

  const notifyExpanded = useCallback(
    (next: boolean) => {
      onExpandedChange?.(next)
    },
    [onExpandedChange],
  )

  const restoreSourceTileVisibility = useCallback(() => {
    tileRefs.current.forEach((el) => {
      if (el) el.style.opacity = ''
    })
  }, [])

  const finishCloseImmediate = useCallback(() => {
    flightTlRef.current?.kill()
    flightTlRef.current = null
    const prevSlot = expandedRef.current?.slotIndex ?? openSnapshotRef.current?.slotIndex
    const savedCam = savedCameraRef.current
    savedCameraRef.current = null
    openSnapshotRef.current = null
    restoreSourceTileVisibility()
    if (wallRef.current) {
      wallRef.current.style.opacity = ''
      wallRef.current.style.filter = ''
    }
    if (savedCam && galleryRef.current) {
      galleryRef.current.setCamera(savedCam.x, savedCam.y)
    }
    galleryRef.current?.unfreeze()
    expandedRef.current = null
    setExpanded(null)
    notifyExpanded(false)
    if (typeof prevSlot === 'number' && shownRef.current) {
      restoreFocusSlotRef.current = prevSlot
    }
  }, [notifyExpanded, restoreSourceTileVisibility])

  // Restore focus only AFTER React removes `inert` from `.sq-wall`.
  useEffect(() => {
    if (expanded !== null || restoreFocusSlotRef.current === null) return
    const slot = restoreFocusSlotRef.current
    if (shownRef.current) tileRefs.current[slot]?.focus({ preventScroll: true })
    restoreFocusSlotRef.current = null
  }, [expanded])

  const openPhoto = useCallback(
    (snapshot: SlotSnapshot) => {
      if (!shownRef.current) return
      const image = INTEREST_IMAGES[snapshot.imageIndex]
      const api = galleryRef.current
      if (!image || !api) return

      if (expandedRef.current) return
      savedCameraRef.current = api.getCamera()
      openSnapshotRef.current = snapshot
      api.freeze()
      notifyExpanded(true)
      expandedRef.current = { image, slotIndex: snapshot.slotIndex, phase: 'opening' }
      setExpanded(expandedRef.current)
    },
    [notifyExpanded],
  )

  const closePhoto = useCallback(() => {
    const cur = expandedRef.current
    if (!cur || cur.phase === 'closing') return
    const api = galleryRef.current
    const flight = flightRef.current
    const veil = veilRef.current
    const story = storyRef.current
    const wall = wallRef.current

    if (reducedMotion || !api || !flight || !veil || !story) {
      finishCloseImmediate()
      return
    }

    // Kill any in-flight open tween and animate smoothly from current interpolated geometry.
    flightTlRef.current?.kill()
    const source = openSnapshotRef.current
    if (!source) {
      finishCloseImmediate()
      return
    }

    setExpanded({ ...cur, phase: 'closing' })
    const dur = CFG.closeDurationMs / 1000
    const tl = gsap.timeline({
      onComplete: () => {
        flightTlRef.current = null
        finishCloseImmediate()
      },
    })
    tl.to(story, { opacity: 0, y: 10, duration: Math.min(0.18, dur * 0.35), ease: 'power2.in' }, 0)
    tl.to(flight, { ...sourcePose(source), duration: dur, ease: 'power3.inOut' }, 0)
    tl.to(veil, { opacity: 0, duration: dur * 0.85, ease: 'power2.inOut' }, 0.04)
    if (wall) {
      tl.to(wall, { opacity: 1, filter: 'saturate(1)', duration: dur * 0.85, ease: 'power2.inOut' }, 0.04)
    }
    flightTlRef.current = tl
  }, [finishCloseImmediate, reducedMotion])

  // Drive shared-element open choreography when `expanded` mounts in 'opening'.
  useLayoutEffect(() => {
    if (!expanded || expanded.phase !== 'opening') return
    const flight = flightRef.current
    const veil = veilRef.current
    const story = storyRef.current
    const wall = wallRef.current
    const sourceBtn = tileRefs.current[expanded.slotIndex]
    const snap = openSnapshotRef.current
    if (!flight || !veil || !story || !snap) return

    closeBtnRef.current?.focus({ preventScroll: true })
    // Hide the source tile immediately so zero duplicate photograph is visible.
    if (sourceBtn) sourceBtn.style.opacity = '0'

    const dest = computeExpandedRect(expanded.image, window.innerWidth, window.innerHeight)

    if (reducedMotion) {
      flight.style.left = `${dest.left.toFixed(2)}px`
      flight.style.top = `${dest.top.toFixed(2)}px`
      flight.style.width = `${dest.width.toFixed(2)}px`
      flight.style.height = `${dest.height.toFixed(2)}px`
      flight.style.transform = 'none'
      veil.style.opacity = '1'
      if (wall) wall.style.opacity = '0.14'
      gsap.set(story, { opacity: 1 })
      setExpanded((cur) => (cur && cur.phase === 'opening' ? { ...cur, phase: 'open' } : cur))
      closeBtnRef.current?.focus({ preventScroll: true })
      return
    }

    gsap.set(flight, sourcePose(snap))
    gsap.set(veil, { opacity: 0 })
    gsap.set(story, { opacity: 0, y: 14 })

    const openDur = CFG.openDurationMs / 1000
    const tl = gsap.timeline({
      onComplete: () => {
        flightTlRef.current = null
        setExpanded((cur) => (cur && cur.phase === 'opening' ? { ...cur, phase: 'open' } : cur))
        closeBtnRef.current?.focus({ preventScroll: true })
      },
    })

    tl.to(flight, {
      left: dest.left, top: dest.top, width: dest.width, height: dest.height,
      rotationX: 0, rotationY: 0, z: 0, scale: 1, duration: openDur, ease: 'power3.inOut',
    }, 0)
    tl.to(veil, { opacity: 1, duration: openDur * 0.8, ease: 'power2.out' }, 0)
    if (wall) {
      tl.to(
        wall,
        { opacity: 0.14, filter: 'saturate(0.2)', duration: openDur * 0.78, ease: 'power2.out' },
        0,
      )
    }
    tl.to(
      story,
      {
        opacity: 1,
        y: 0,
        duration: CFG.textRevealDurationMs / 1000,
        ease: 'power3.out',
      },
      CFG.textRevealDelayMs / 1000,
    )
    flightTlRef.current = tl
  }, [expanded?.image.id, expanded?.slotIndex, expanded?.phase === 'opening', reducedMotion])

  // Keep expanded photo cleanly fitted if viewport resizes while open.
  useEffect(() => {
    if (!expanded || expanded.phase !== 'open' || !flightRef.current) return
    const dest = computeExpandedRect(expanded.image, viewport.w, viewport.h)
    const flight = flightRef.current
    flight.style.left = `${dest.left.toFixed(2)}px`
    flight.style.top = `${dest.top.toFixed(2)}px`
    flight.style.width = `${dest.width.toFixed(2)}px`
    flight.style.height = `${dest.height.toFixed(2)}px`
    flight.style.transform = 'none'
  }, [expanded, viewport.w, viewport.h])

  // Keep focus in the story. Wheel input still belongs to the master timeline.
  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closePhoto()
      } else if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown' ||
        e.key === ' '
      ) {
        // Prevent background page scrolling via keys while reading a photograph.
        const active = document.activeElement
        if (e.key === ' ' && active === closeBtnRef.current) return
        e.preventDefault()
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
    return () => {
      window.removeEventListener('keydown', onKey, true)
    }
  }, [expanded, closePhoto])

  // Track viewport resizes cleanly.
  useEffect(() => {
    const onResize = () => {
      if (expandedRef.current) finishCloseImmediate()
      setViewport({ w: window.innerWidth, h: window.innerHeight })
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [finishCloseImmediate])

  // Mount infinite gallery controller once the wall element is in view.
  useLayoutEffect(() => {
    const wall = wallRef.current
    if (!wall) return
    const api = createInfiniteGallery(wall, {
      onSelect: openPhoto,
    })
    galleryRef.current = api
    return () => {
      api.dispose()
      galleryRef.current = null
    }
  }, [openPhoto])

  useLayoutEffect(() => {
    const api = galleryRef.current
    if (!api) return
    api.setLayout(layout, tileRefs.current, bandRefs.current)
  }, [layout])

  useLayoutEffect(() => {
    galleryRef.current?.setReducedMotion(reducedMotion)
  }, [reducedMotion])

  useLayoutEffect(() => {
    galleryRef.current?.setActive(shown)
  }, [shown])

  // Keyboard panning with Arrow keys when focused in the gallery wall (closed state).
  useEffect(() => {
    if (!shown || expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const step = 110
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        galleryRef.current?.panBy(-step, 0)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        galleryRef.current?.panBy(step, 0)
      } else if (e.key === 'ArrowUp' && document.activeElement?.closest('.sq-wall')) {
        e.preventDefault()
        galleryRef.current?.panBy(0, -step)
      } else if (e.key === 'ArrowDown' && document.activeElement?.closest('.sq-wall')) {
        e.preventDefault()
        galleryRef.current?.panBy(0, step)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown, expanded])

  useImperativeHandle(
    ref,
    () => ({
      applyTransition(aiRaw: number, icRaw: number, reduced: boolean) {
        const stage = rootRef.current!
        const ai = reduced ? Number(aiRaw >= 0.5) : aiRaw
        const ic = reduced ? Number(icRaw >= 0.5) : icRaw
        if (ai > 0 && !loadedRef.current) {
          loadedRef.current = true
          setLoaded(true)
        }
        const visible = ai > 0.18 && ic < 0.56
        const interactive = ai >= 0.98 && ic === 0

        // Freeze gallery panning deterministically while turning into Contact (without mutating camera).
        if (ic > 0 && !transitionFrozenRef.current) {
          transitionFrozenRef.current = true
          galleryRef.current?.freeze()
        } else if (ic === 0 && transitionFrozenRef.current) {
          transitionFrozenRef.current = false
          anchorSlotRef.current = null
          galleryRef.current?.setHiddenSlot(null)
          if (!expandedRef.current) galleryRef.current?.unfreeze()
        }

        if (shownRef.current !== interactive) {
          shownRef.current = interactive
          galleryRef.current?.setActive(interactive)
          if (!interactive && expandedRef.current) finishCloseImmediate()
          setShown(interactive)
        }

        const style = stage.style
        if (!visible && style.display === 'none') return
        stage.inert = !interactive
        style.display = visible ? 'block' : 'none'
        style.visibility = visible ? 'visible' : 'hidden'
        style.pointerEvents = interactive ? 'auto' : 'none'
        style.clipPath = 'none'
        style.zIndex = !visible ? '0' : ic > 0 ? '11' : '12'

        // Lift the glass off a single, sharp wall. Its camera transform remains
        // owned by infiniteGallery, even while individual prints recede in Z.
        const enterT = smooth(seg(ai, 0.18, 0.92))
        const dark = smooth(seg(ic, 0.14, 0.40))
        const leave = smooth(seg(ic, 0, 0.40))
        style.opacity = '1'
        style.backgroundColor = `rgba(238,244,248,${1 - dark})`
        const wall = wallRef.current
        if (wall && !expandedRef.current) {
          wall.style.transform = enterT === 1 ? 'none' : `scale(${mix(0.95, 1, enterT)})`
          wall.style.opacity = '1'
          wall.style.filter = 'none'
          tileRefs.current.forEach((tile, i) => {
            if (!tile) return
            const offset = (i % 5) * 0.028
            const depth = smooth(seg(ic, offset, 0.40 + offset))
            tile.style.translate = ic ? `0 0 ${-depth * 780}px` : ''
            tile.style.setProperty('--print-alpha', String(1 - smooth(seg(ic, 0.16 + offset, 0.44 + offset))))
          })
        }
        style.setProperty('--band-alpha', String(smooth(seg(ai, 0.44, 0.92)) * (1 - leave)))
        style.setProperty('--band-depth', `${-leave * 780}px`)
      },
      getLastPrintAnchor() {
        const api = galleryRef.current
        if (!api) return null
        let snap = anchorSlotRef.current !== null ? api.getSnapshot(anchorSlotRef.current) : null
        if (!snap) {
          snap = api.pickAnchorSlot()
          if (snap) anchorSlotRef.current = snap.slotIndex
        }
        if (!snap) return null
        const image = INTEREST_IMAGES[snap.imageIndex]
        if (!image) return null
        return {
          image,
          slotIndex: snap.slotIndex,
          left: snap.left,
          top: snap.top,
          width: snap.width,
          height: snap.height,
          rotX: snap.rotX,
          rotY: snap.rotY,
          tz: snap.tz,
          scale: snap.scale,
        }
      },
      setBridgeActive(slotIndex) {
        galleryRef.current?.setHiddenSlot(slotIndex)
      },
      pause() {
        transitionFrozenRef.current = false
        anchorSlotRef.current = null
        galleryRef.current?.setHiddenSlot(null)
        galleryRef.current?.setActive(false)
        if (expandedRef.current) finishCloseImmediate()
      },
      isExpanded: () => Boolean(expandedRef.current),
    }),
    [finishCloseImmediate],
  )

  // Ensure flight timeline is cleaned up on unmount.
  useEffect(() => {
    return () => {
      flightTlRef.current?.kill()
      flightTlRef.current = null
    }
  }, [])

  const isExpanded = Boolean(expanded)
  const storyCopyStyle = useMemo(() => {
    if (!expanded) return undefined
    const { left, width, gutter, storyWidth } = computeExpandedRect(expanded.image, viewport.w, viewport.h)
    return {
      left: `${Math.round(left + width + gutter)}px`,
      width: `${storyWidth}px`,
    }
  }, [expanded, viewport.w, viewport.h])

  return (
    <section
      ref={rootRef}
      className="beyond"
      aria-label={`${SIDE_QUESTS_COPY.headlineLine1} ${SIDE_QUESTS_COPY.headlineLine2} — ${SIDE_QUESTS_COPY.supporting}`}
      inert={!shown}
      aria-hidden={!shown}
      data-expanded={isExpanded ? 'true' : 'false'}
    >
      <div
        ref={wallRef}
        className="sq-wall"
        role="group"
        aria-label="Photographs. Move to explore, use arrow keys to pan, or Tab and Enter to inspect."
        inert={isExpanded}
      >
        {layout.slots.map((slot) => {
          const failed = failedIds[slot.image.id]
          return (
            <button
              key={`${slot.col}-${slot.row}`}
              ref={(el) => {
                tileRefs.current[slot.slotIndex] = el
              }}
              type="button"
              className="sq-tile"
              data-slot-index={slot.slotIndex}
              data-image-id={slot.image.id}
              data-primary={slot.isPrimary ? 'true' : undefined}
              tabIndex={slot.isPrimary && !isExpanded ? 0 : -1}
              aria-hidden={slot.isPrimary ? undefined : true}
              aria-label={slot.isPrimary ? `Inspect ${slot.image.title}` : undefined}
              onFocus={(event) => {
                if (slot.isPrimary && !isExpanded && restoreFocusSlotRef.current === null && event.currentTarget.matches(':focus-visible')) {
                  galleryRef.current?.centerSlot(slot.slotIndex)
                }
              }}
              style={{
                width: `${slot.width}px`,
                height: `${slot.height}px`,
              }}
            >
              {loaded && !failed ? (
                <img
                  src={slot.image.src}
                  alt={slot.isPrimary ? slot.image.alt : ''}
                  width={slot.image.width}
                  height={slot.image.height}
                  draggable={false}
                  decoding="async"
                  style={{ objectPosition: slot.image.objectPosition ?? '50% 50%' }}
                  onError={() =>
                    setFailedIds((prev) =>
                      prev[slot.image.id] ? prev : { ...prev, [slot.image.id]: true },
                    )
                  }
                />
              ) : loaded && failed ? (
                <span className="sq-fallback">
                  <strong>{slot.image.title}</strong>
                  <span>{slot.image.alt}</span>
                </span>
              ) : null}
            </button>
          )
        })}
        {layout.bands.map((band) => (
          <div
            key={`band-${band.col}-${band.row}`}
            ref={(el) => {
              bandRefs.current[band.bandIndex] = el
            }}
            className={`sq-band sq-band-${band.kind}`}
            aria-hidden="true"
            style={{
              width: `${band.width}px`,
              height: `${band.height}px`,
            }}
          >
            {band.kind === 'hero' ? (
              <>
                <span className="sq-band-title">
                  {SIDE_QUESTS_COPY.headlineLine1}
                  <br />
                  {SIDE_QUESTS_COPY.headlineLine2}
                </span>
                <span className="sq-band-sub">{SIDE_QUESTS_COPY.supporting}</span>
                <span className="sq-band-hint">{SIDE_QUESTS_COPY.instruction}</span>
              </>
            ) : (
              <span className="sq-band-hint">{SIDE_QUESTS_COPY.instruction}</span>
            )}
          </div>
        ))}
      </div>

      {expanded && (
        <div
          ref={dialogRef}
          className="sq-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sq-story-title"
          aria-describedby="sq-story-desc"
        >
          <div
            ref={veilRef}
            className="sq-veil"
            aria-hidden="true"
            onClick={closePhoto}
          />
          <div ref={flightRef} className="sq-flight">
            {!failedIds[expanded.image.id] ? (
              <img
                src={expanded.image.src}
                alt={expanded.image.alt}
                width={expanded.image.width}
                height={expanded.image.height}
                draggable={false}
                style={{ objectPosition: expanded.image.objectPosition ?? '50% 50%' }}
              />
            ) : (
              <div className="sq-fallback sq-fallback-expanded">
                <strong>{expanded.image.title}</strong>
                <span>{expanded.image.alt}</span>
              </div>
            )}
          </div>
          <div
            ref={storyRef}
            className="sq-story"
            style={storyCopyStyle}
          >
            <span className="sq-story-flag">{SIDE_QUESTS_COPY.placeholderFlag}</span>
            <h2 id="sq-story-title">{expanded.image.title.replace(/^Placeholder \d+ · /, '')}</h2>
            <p id="sq-story-desc">{expanded.image.description}</p>
            {expanded.image.credit && <p className="sq-story-credit">{expanded.image.credit}</p>}
            <button
              ref={closeBtnRef}
              type="button"
              className="sq-close"
              onClick={closePhoto}
              aria-label={SIDE_QUESTS_COPY.closeLabel}
            >
              <span aria-hidden="true">×</span>
              <span>Close</span>
            </button>
          </div>
        </div>
      )}
    </section>
  )
})
