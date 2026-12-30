import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import gsap from 'gsap'
import { smooth, type PortraitFrame } from '../globe/signal'
import portrait from '../../assets/portrait-human.webp'
import { FACTS, SUBJECT } from '../../config/content'
import { buildAsciiPortrait, type AsciiPortraitCache } from './asciiPortrait'

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(b - a, 1e-6))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export interface SubjectBriefingHandle {
  /** Scroll-driven reveal strictly owned by the single master GSAP ScrollTrigger. */
  bounds: () => DOMRect | undefined
  getArcDotAnchor: () => { x: number; y: number } | null
  applyProgress: (localP: number, aw: number, interactive: boolean,
    frame: PortraitFrame, bounds: DOMRect) => void
  /** Resets active hover/parallax cleanly when leaving the chapter or replaying. */
  resetInteraction: () => void
}

interface SubjectBriefingProps {
  reducedMotion: boolean
  onPortraitReady: (img: HTMLImageElement) => void
  preload: boolean
  onGlobeParallax?: (dx: number, dy: number) => void
}

const WAVE_SEGMENTS = 96

export const SubjectBriefing = forwardRef<SubjectBriefingHandle, SubjectBriefingProps>(
  function SubjectBriefing({ reducedMotion, onGlobeParallax, onPortraitReady, preload }, ref) {
    const sceneRef = useRef<HTMLDivElement>(null)
    const titleMaskRef = useRef<HTMLHeadingElement>(null)
    const copyRef = useRef<HTMLDivElement>(null)
    const portraitScrollRef = useRef<HTMLDivElement>(null)
    const boundsRef = useRef<DOMRect | undefined>(undefined)
    const portraitTiltRef = useRef<HTMLDivElement>(null)
    const portraitHitRef = useRef<HTMLDivElement>(null)
    const arcParallaxRef = useRef<HTMLDivElement>(null)
    const imgRef = useRef<HTMLImageElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    const [machineToggle, setMachineToggle] = useState(false)
    const [inspecting, setInspecting] = useState(false)

    // Imperative animation state (zero React rerenders per frame)
    const asciiCacheRef = useRef<AsciiPortraitCache | null>(null)
    const maskCanvasRef = useRef<HTMLCanvasElement | null>(null)
    const interactiveRef = useRef(false)
    const hoveringRef = useRef(false)
    const machineToggleRef = useRef(false)
    const imgReadyRef = useRef(false)
    const lensState = useRef({
      x: 0,
      y: 0,
      wave: 0,
      clientX: 0,
      clientY: 0,
      fullMachine: 0, // 0 = human, 1 = full machine toggle
      scrollAscii: 0, // scroll entry ASCII silhouette opacity [0..1]
    })
    const quickRefs = useRef<{
      px?: gsap.QuickToFunc
      py?: gsap.QuickToFunc
      prx?: gsap.QuickToFunc
      pry?: gsap.QuickToFunc
      ax?: gsap.QuickToFunc
      ay?: gsap.QuickToFunc
      gx?: gsap.QuickToFunc
      gy?: gsap.QuickToFunc
      followX?: gsap.QuickToFunc
      followY?: gsap.QuickToFunc
      waveTween?: gsap.core.Tween
      toggleTween?: gsap.core.Tween
    }>({})
    const globeProxyRef = useRef({ x: 0, y: 0 })
    const onGlobeParallaxRef = useRef(onGlobeParallax)
    onGlobeParallaxRef.current = onGlobeParallax

    const drawCanvas = useCallback(() => {
      const canvas = canvasRef.current
      const cache = asciiCacheRef.current
      const img = imgRef.current
      const plane = portraitScrollRef.current
      const tilt = portraitTiltRef.current
      if (!canvas || !cache || !img || !plane || !tilt) return

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const w = canvas.width
      const h = canvas.height
      const st = lensState.current
      const mix = Math.max(st.scrollAscii, st.fullMachine, Number(st.wave >= 1))
      const lens = st.wave > 0 && mix < 1
      if (!mix && !lens && img.style.opacity === '1') return
      ctx.clearRect(0, 0, w, h)
      // Show the original DOM image at rest. During inspection composite both
      // representations once so antialiased contours never double in density.
      img.style.opacity = mix || lens ? '0' : '1'
      if (!mix && !lens) return
      ctx.save()
      if (mix < 1) {
        ctx.globalAlpha = 1 - mix
        ctx.drawImage(img, 0, 0)
      }
      if (mix) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = mix
        ctx.drawImage(cache.canvas, 0, 0)
      }
      ctx.restore()

      if (lens) {
        const rect = plane.getBoundingClientRect()
        const scale = w / rect.width
        if (hoveringRef.current) {
          // Intersect the screen ray with the current, damped z=0 image plane.
          // Both CSS origins are centered. A transformed bounding box alone
          // cannot undo the perspective divide, even with a stationary mouse.
          const m = new DOMMatrixReadOnly(getComputedStyle(tilt).transform)
          const depth = parseFloat(getComputedStyle(plane).perspective)
          const sx = st.clientX - rect.left - rect.width / 2
          const sy = st.clientY - rect.top - rect.height / 2
          const a = m.m11 + sx * m.m13 / depth
          const b = m.m21 + sx * m.m23 / depth
          const c = m.m12 + sy * m.m13 / depth
          const d = m.m22 + sy * m.m23 / depth
          const det = a * d - b * c
          st.x = w / 2 + scale * ((sx - m.m41) * d - (sy - m.m42) * b) / det
          st.y = h / 2 + scale * ((sy - m.m42) * a - (sx - m.m41) * c) / det
        }
        const cx = st.x
        const cy = st.y
        // A finite front crosses even the farthest corner. The soft mask
        // modulates glyph coverage without displacing a single image pixel.
        const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))
        const radius = st.wave * (reach * 1.11 + 32 * scale)
        const traceWave = (target: CanvasRenderingContext2D) => {
          target.beginPath()
          for (let i = 0; i <= WAVE_SEGMENTS; i++) {
            const a = (i / WAVE_SEGMENTS) * Math.PI * 2
            const wave = 0.044 * Math.sin(3 * a + st.wave * 4) +
              0.023 * Math.cos(5 * a - st.wave * 3) + 0.012 * Math.sin(9 * a + st.wave)
            const r = radius * (1 + wave)
            target.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
          }
          target.closePath()
        }

        let mCanvas = maskCanvasRef.current
        if (!mCanvas) {
          mCanvas = document.createElement('canvas')
          maskCanvasRef.current = mCanvas
        }
        if (mCanvas.width !== w || mCanvas.height !== h) {
          mCanvas.width = w
          mCanvas.height = h
        }
        const mCtx = mCanvas.getContext('2d')
        if (!mCtx) return
        mCtx.clearRect(0, 0, w, h)
        mCtx.save()
        mCtx.filter = `blur(${9 * scale}px)`
        traceWave(mCtx)
        mCtx.fill()
        mCtx.restore()

        ctx.save()
        ctx.globalCompositeOperation = 'destination-out'
        ctx.drawImage(mCanvas, 0, 0)
        mCtx.save()
        mCtx.globalCompositeOperation = 'source-in'
        mCtx.drawImage(cache.canvas, 0, 0)
        mCtx.restore()
        ctx.globalCompositeOperation = 'lighter'
        ctx.drawImage(mCanvas, 0, 0)
        ctx.restore()
      }
    }, [])

    const ensureAsciiCache = useCallback(() => {
      const img = imgRef.current
      const hit = portraitHitRef.current
      const canvas = canvasRef.current
      if (!img || !hit || !canvas || !imgReadyRef.current) return

      const cssW = hit.clientWidth
      const cssH = hit.clientHeight
      if (asciiCacheRef.current) return
      const built = buildAsciiPortrait(img, cssW, cssH)
      if (built) {
        asciiCacheRef.current = built
        canvas.width = built.width
        canvas.height = built.height
        drawCanvas()
      }
    }, [drawCanvas])

    const resetParallaxToNeutral = useCallback((immediate = false) => {
      const q = quickRefs.current
      q.px?.(0)
      q.py?.(0)
      q.prx?.(0)
      q.pry?.(0)
      q.ax?.(0)
      q.ay?.(0)
      q.gx?.(0)
      q.gy?.(0)
      if (immediate) {
        for (const move of [q.px, q.py, q.prx, q.pry, q.ax, q.ay, q.gx, q.gy]) {
          move?.tween.progress(1)
        }
      }
    }, [])

    const propagate = useCallback((open: boolean) => {
      const st = lensState.current
      const q = quickRefs.current
      q.waveTween?.kill()
      const wave = Number(open)
      hoveringRef.current = open
      setInspecting(open)
      if (reducedMotion) {
        st.wave = wave
        drawCanvas()
        return
      }
      q.waveTween = gsap.to(st, {
        wave,
        duration: (open ? 0.82 : 0.62) * Math.abs(wave - st.wave),
        ease: 'power1.inOut',
        onUpdate: drawCanvas,
      })
    }, [drawCanvas, reducedMotion])

    const resetInteraction = useCallback(() => {
      hoveringRef.current = false
      setInspecting(false)
      quickRefs.current.waveTween?.kill()
      quickRefs.current.followX?.tween.pause()
      quickRefs.current.followY?.tween.pause()
      quickRefs.current.toggleTween?.kill()
      lensState.current.wave = 0
      lensState.current.fullMachine = Number(machineToggleRef.current)
      resetParallaxToNeutral(true)
      drawCanvas()
    }, [drawCanvas, resetParallaxToNeutral])

    // Scroll-driven reveal choreography owned by the master ScrollTrigger
    const applyProgress = useCallback(
      (p: number, aw: number, interactive: boolean, frame: PortraitFrame, bounds: DOMRect) => {
        if (interactiveRef.current && !interactive) resetInteraction()
        interactiveRef.current = interactive

        const develop = smooth(seg(p, 0.56, 0.683))
        const release = smooth(seg(aw, 0.11, 0.27))
        lensState.current.scrollAscii = Math.max(1 - smooth(seg(p, 0.665, 0.842)), smooth(seg(aw, 0.005, 0.15)))

        const plane = portraitScrollRef.current
        if (plane) {
          plane.style.opacity = String(develop * (1 - release))
          plane.style.transform = `translate3d(${frame.x - bounds.left}px,${frame.y - bounds.top}px,0) scale(${frame.scale})`
        }

        if (titleMaskRef.current) {
          const title = smooth(seg(p, 0.741, 0.913))
          const leave = smooth(seg(aw, 0.02, 0.23))
          titleMaskRef.current.style.opacity = String(1 - leave)
          const edge = title * 145
          titleMaskRef.current.style.maskImage = title === 1 ? 'none' :
            `linear-gradient(90deg, black ${edge - 45}%, transparent ${edge}%)`
          titleMaskRef.current.style.transform = `translate3d(0,${24 * (1 - title) - 18 * leave}px,0)`
        }

        if (copyRef.current) {
          copyRef.current.inert = !interactive || p < 0.94
          const items = copyRef.current.querySelectorAll<HTMLElement>('[data-sub-reveal]')
          items.forEach((el, idx) => {
            const rt = easeOut(seg(p, 0.825 + idx * 0.018, 0.947 + idx * 0.01))
            const leave = smooth(seg(aw + idx * 0.009, 0.035, 0.24))
            el.style.opacity = String(rt * (1 - leave))
            el.style.clipPath = rt === 1 ? 'none' : `inset(0 0 ${(1 - rt) * 100}% 0)`
            el.style.transform = `translate3d(0,${(1 - rt) * 12 - leave * 14}px,0)`
          })
        }

        if (arcParallaxRef.current) {
          const arcIn = easeOut(seg(p, 0.745, 0.935))
          const exitT = smooth(seg(aw, 0.12, 0.32))
          const arcScale = 0.94 + 0.06 * arcIn
          arcParallaxRef.current.style.opacity = String(arcIn * (1 - exitT))
          const inner = arcParallaxRef.current.firstElementChild as HTMLElement | null
          const dot = inner?.querySelector('circle')
          if (dot) dot.style.visibility = aw >= 0.14 ? 'hidden' : ''
          if (inner) inner.style.transform = `scale(${arcScale.toFixed(4)})`
        }

        if (develop > 0 && release < 1 && imgReadyRef.current) {
          if (!asciiCacheRef.current) ensureAsciiCache()
          else drawCanvas()
        }
      },
      [drawCanvas, ensureAsciiCache, resetInteraction],
    )

    useImperativeHandle(ref, () => ({
      applyProgress,
      bounds() {
        const plane = portraitScrollRef.current
        if (plane && !boundsRef.current) {
          const transform = plane.style.transform
          plane.style.transform = 'none'
          boundsRef.current = plane.getBoundingClientRect()
          plane.style.transform = transform
        }
        return boundsRef.current
      },
      getArcDotAnchor() {
        const dot = arcParallaxRef.current?.querySelector('circle')
        if (dot) {
          const r = dot.getBoundingClientRect()
          if (r.width > 0 || r.height > 0) {
            return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 }
          }
        }
        const arc = arcParallaxRef.current
        if (!arc) return null
        const ar = arc.getBoundingClientRect()
        if (!ar.width || !ar.height) return null
        return { x: ar.left + ar.width * (670 / 800), y: ar.top + ar.height * (210 / 800) }
      },
      resetInteraction() {
        machineToggleRef.current = false
        setMachineToggle(false)
        resetInteraction()
      },
    }), [applyProgress, resetInteraction])

    // Initialize GSAP quickTo drivers once (zero independent perpetual rAF loops)
    useEffect(() => {
      const q = quickRefs.current
      if (portraitTiltRef.current) {
        q.px = gsap.quickTo(portraitTiltRef.current, 'x', { duration: 0.65, ease: 'power3.out' })
        q.py = gsap.quickTo(portraitTiltRef.current, 'y', { duration: 0.65, ease: 'power3.out' })
        q.prx = gsap.quickTo(portraitTiltRef.current, 'rotationX', { duration: 0.65, ease: 'power3.out' })
        q.pry = gsap.quickTo(portraitTiltRef.current, 'rotationY', { duration: 0.65, ease: 'power3.out' })
      }
      if (arcParallaxRef.current) {
        q.ax = gsap.quickTo(arcParallaxRef.current, 'x', { duration: 0.65, ease: 'power3.out' })
        q.ay = gsap.quickTo(arcParallaxRef.current, 'y', { duration: 0.65, ease: 'power3.out' })
      }
      q.gx = gsap.quickTo(globeProxyRef.current, 'x', {
        duration: 0.65,
        ease: 'power3.out',
        onUpdate: () => onGlobeParallaxRef.current?.(globeProxyRef.current.x, globeProxyRef.current.y),
      })
      q.gy = gsap.quickTo(globeProxyRef.current, 'y', {
        duration: 0.65,
        ease: 'power3.out',
        onUpdate: () => onGlobeParallaxRef.current?.(globeProxyRef.current.x, globeProxyRef.current.y),
      })

      q.followX = gsap.quickTo(lensState.current, 'clientX', { duration: 0.24, ease: 'power2.out' })
      q.followY = gsap.quickTo(lensState.current, 'clientY', { duration: 0.24, ease: 'power2.out' })
      if (reducedMotion) resetInteraction()

      const onResize = () => {
        boundsRef.current = undefined
        resetInteraction()
        asciiCacheRef.current = null
        ensureAsciiCache()
      }
      window.addEventListener('resize', onResize, { passive: true, capture: true })

      // Re-draw ASCII once IBM Plex Mono font is definitely loaded
      let cancelled = false
      document.fonts?.ready.then(() => {
        if (cancelled) return
        asciiCacheRef.current = null
        ensureAsciiCache()
      })

      const onVisibility = () => {
        if (document.hidden) resetInteraction()
      }
      document.addEventListener('visibilitychange', onVisibility)

      return () => {
        cancelled = true
        window.removeEventListener('resize', onResize, true)
        document.removeEventListener('visibilitychange', onVisibility)
        q.waveTween?.kill()
        q.followX?.tween.kill()
        q.followY?.tween.kill()
        q.toggleTween?.kill()
        for (const move of [q.px, q.py, q.prx, q.pry, q.ax, q.ay, q.gx, q.gy]) {
          move?.tween.kill()
        }
      }
    }, [ensureAsciiCache, reducedMotion, resetInteraction])

    // Sync keyboard Human / Machine toggle
    const handleToggleMachine = useCallback(() => {
      const next = !machineToggleRef.current
      machineToggleRef.current = next
      setMachineToggle(next)
      quickRefs.current.toggleTween?.kill()
      hoveringRef.current = false
      setInspecting(false)
      quickRefs.current.waveTween?.kill()
      lensState.current.wave = 0
      ensureAsciiCache()
      if (reducedMotion) {
        lensState.current.fullMachine = Number(next)
        drawCanvas()
      } else {
        quickRefs.current.toggleTween = gsap.to(lensState.current, {
          fullMachine: Number(next),
          duration: 0.45,
          ease: 'power3.inOut',
          onUpdate: drawCanvas,
        })
      }
    }, [drawCanvas, ensureAsciiCache, reducedMotion])

    // Scene-wide 2.5D pointer parallax (bounded & damped, strictly disabled when inactive or reduced motion)
    const handleScenePointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!interactiveRef.current || reducedMotion || e.pointerType === 'touch') return
        const rect = sceneRef.current?.getBoundingClientRect()
        if (!rect || rect.width === 0 || rect.height === 0) return
        const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1))
        const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1))
        const q = quickRefs.current
        q.gx?.(nx * 3)
        q.gy?.(ny * 1.8)
        q.px?.(nx * 16)
        q.py?.(ny * 10)
        q.pry?.(nx * 2)
        q.prx?.(-ny)
        q.ax?.(nx * 22)
        q.ay?.(ny * 13.2)
      },
      [reducedMotion],
    )

    const handleScenePointerLeave = useCallback(() => {
      if (interactiveRef.current && !reducedMotion) resetParallaxToNeutral()
    }, [reducedMotion, resetParallaxToNeutral])

    // The cached alpha grid keeps transparent corners outside the hit area.
    const handlePortraitMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactiveRef.current || machineToggleRef.current || e.pointerType === 'touch') return
      const cache = asciiCacheRef.current
      if (!cache) return
      const { offsetX, offsetY } = e.nativeEvent
      const x = Math.floor(offsetX / e.currentTarget.clientWidth * cache.cols)
      const y = Math.floor(offsetY / e.currentTarget.clientHeight * cache.rows)
      const inside = cache.alpha[y * cache.cols + x] > 0.3
      const st = lensState.current
      if (!inside) {
        if (hoveringRef.current) propagate(false)
        return
      }
      if (!hoveringRef.current) {
        if (!st.wave) {
          st.clientX = e.clientX
          st.clientY = e.clientY
        }
        propagate(true)
      }
      if (!reducedMotion && st.wave < 1) {
        quickRefs.current.followX?.(e.clientX, st.clientX)
        quickRefs.current.followY?.(e.clientY, st.clientY)
      }
    }, [propagate, reducedMotion])

    const handlePortraitLeave = useCallback(() => {
      if (hoveringRef.current) propagate(false)
    }, [propagate])

    useEffect(() => {
      // Start once the opening is ready. Replay keeps the decoded asset.
      const img = imgRef.current
      if (img && preload && !img.hasAttribute('src')) img.src = portrait
    }, [preload])

    const handleImgLoad = useCallback(() => {
      imgReadyRef.current = true
      ensureAsciiCache()
      if (imgRef.current) onPortraitReady(imgRef.current)
    }, [ensureAsciiCache, onPortraitReady])

    const isMachineActive = inspecting || machineToggle

    return (
      <div
        ref={sceneRef}
        className="subject-scene"
        data-subject-content
        data-portrait-mode={isMachineActive ? 'machine' : 'human'}
        onPointerMove={handleScenePointerMove}
        onPointerLeave={handleScenePointerLeave}
      >
        <div className="subject-editorial">
          <div className="subject-title-slot">
            <h2 ref={titleMaskRef} className="subject-wordmark" data-sub-mask>
              {SUBJECT.name}
            </h2>
          </div>

          <div className="subject-copy" ref={copyRef}>
            <p className="subject-lead" data-sub-reveal>
              <span>{SUBJECT.leadLine1}</span>
              <span>{SUBJECT.leadLine2}</span>
            </p>

            <p className="subject-intro" data-sub-reveal>
              {SUBJECT.intro}
            </p>

            <dl className="subject-facts">
              {FACTS.map((f) => (
                <div key={f.id} data-sub-reveal>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>

            <div className="subject-controls" data-sub-reveal>
              <button
                type="button"
                className="subject-mode-toggle"
                aria-label="Human-readable or machine-readable portrait"
                aria-pressed={machineToggle}
                onClick={handleToggleMachine}
              >
                <span className="smt-pip" aria-hidden="true" />
                <span className="smt-label">
                  {isMachineActive ? 'MACHINE-READABLE' : 'HUMAN-READABLE'}
                </span>
              </button>
              <span className="subject-hint" aria-hidden={isMachineActive}>
                Look closer.
              </span>
            </div>
          </div>
        </div>

        {/* Right portrait plane (scroll owner outer, 2.5D pointer tilt owner inner; shared box for Human + ASCII) */}
        <div className="subject-portrait-scroll" ref={portraitScrollRef}>
          <div className="subject-portrait-tilt" ref={portraitTiltRef}>
            <div
              className="sp-frame"
              ref={portraitHitRef}
              onPointerMove={handlePortraitMove}
              onPointerLeave={handlePortraitLeave}
            >
              <img
                ref={imgRef}
                className="sp-human"
                data-sub-portrait
                width="880"
                height="1040"
                alt="Wafiq wearing a grey blazer and deep red polo"
                draggable={false}
                onLoad={handleImgLoad}
              />
              <canvas
                ref={canvasRef}
                className="sp-machine"
                data-sub-ascii
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Foreground optical registration arc derived from existing orbital language (±22px parallax) */}
        <div className="subject-arc-parallax" ref={arcParallaxRef} aria-hidden="true">
          <div className="subject-arc-scale">
            <svg viewBox="0 0 800 800" className="subject-arc-svg">
              <path
                d="M 185 110 A 340 340 0 0 1 670 210"
                fill="none"
                stroke="#020304"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
              <path
                d="M 695 540 A 340 340 0 0 1 560 695"
                fill="none"
                stroke="#020304"
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="3 10"
              />
              <circle cx="670" cy="210" r="2.5" fill="#E53935" fillOpacity="0.82" />
              <line x1="176" y1="103" x2="194" y2="117" stroke="#020304" strokeOpacity="0.24" strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>
    )
  },
)
