import { useEffect, useRef } from 'react'
import { GLOBE_VISUAL_CONFIG } from '../../config/briefing'
import { createCanvasFallbackGlobe } from './canvasFallback'
import { createWebGLGlobe, supportsWebGL, type GlobeController, type GlobeState } from './globeScene'

interface GlobeStageProps {
  onControllerReady: (controller: GlobeController) => void
  onModeChange?: (mode: 'webgl' | 'canvas-fallback') => void
  /** Imperative frame listener (zero React re-renders) for syncing marker & reticle. */
  onFrameSync?: (state: Readonly<GlobeState>) => void
}

function formatDeg(deg: number, pos: string, neg: string): string {
  const abs = Math.abs(deg).toFixed(1)
  return `${abs}°${deg >= 0 ? pos : neg}`
}

/**
 * Isolated Globe Stage module.
 * Owns WebGL/Canvas renderer lifecycle, automatic fallback, and pixel-synced
 * orbital framing reticle. Reticle shifts & fades automatically with globe state.
 */
export function GlobeStage({ onControllerReady, onModeChange, onFrameSync }: GlobeStageProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const coordRef = useRef<HTMLSpanElement>(null)
  const controllerRef = useRef<GlobeController | null>(null)
  const onFrameSyncRef = useRef(onFrameSync)
  onFrameSyncRef.current = onFrameSync

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let disposed = false

    const syncOverlay = (state: Readonly<GlobeState>) => {
      if (ringRef.current && state.radiusPx > 0) {
        ringRef.current.style.setProperty('--globe-radius', `${state.radiusPx.toFixed(2)}px`)
        ringRef.current.style.setProperty(
          '--globe-outer-radius',
          `${(state.radiusPx * GLOBE_VISUAL_CONFIG.outerRingScale).toFixed(2)}px`,
        )
        const shiftPx = state.offsetXFraction * (mount.clientWidth || window.innerWidth)
        ringRef.current.style.setProperty('--globe-shift-x', `${shiftPx.toFixed(2)}px`)
        // Reticle gently fades out cleanly once aperture expands so no ghost pill sits over Subject Briefing
        const invFade = state.aperture.active ? 0 : 1
        ringRef.current.style.opacity = String(
          Math.max(0, Math.min(1, state.reveal * state.opacity * invFade)),
        )
      }
      if (coordRef.current) {
        coordRef.current.textContent = `${formatDeg(state.lonDeg, 'E', 'W')}  ${formatDeg(state.latDeg, 'N', 'S')}`
      }
      onFrameSyncRef.current?.(state)
    }

    const initFallback = () => {
      if (disposed) return
      controllerRef.current?.dispose()
      const fb = createCanvasFallbackGlobe(mount, { onFrame: syncOverlay })
      controllerRef.current = fb
      onModeChange?.(fb.mode)
      onControllerReady(fb)
    }

    if (supportsWebGL()) {
      try {
        const gl = createWebGLGlobe(mount, {
          onFrame: syncOverlay,
          onContextLost: initFallback,
        })
        controllerRef.current = gl
        onModeChange?.(gl.mode)
        onControllerReady(gl)
      } catch {
        initFallback()
      }
    } else {
      initFallback()
    }

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth
      const h = mount.clientHeight || window.innerHeight
      controllerRef.current?.resize(w, h)
    }

    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      disposed = true
      window.removeEventListener('resize', onResize)
      controllerRef.current?.dispose()
      controllerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="globe-stage" data-globe-stage aria-hidden="true">
      <div className="globe-canvas-host" ref={mountRef} />

      <div className="globe-orbital-frame" ref={ringRef} data-globe-reticle>
        <span className="orb-axis orb-axis-h" />
        <span className="orb-axis orb-axis-v" />
        <div className="orb-limb" />
        <svg className="orb-outer-svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet">
          <circle
            cx="200"
            cy="200"
            r="196"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="2 7"
            opacity="0.45"
          />
          <line x1="200" y1="0" x2="200" y2="12" stroke="currentColor" strokeWidth="1" opacity="0.75" />
          <line x1="200" y1="388" x2="200" y2="400" stroke="currentColor" strokeWidth="1" opacity="0.75" />
          <line x1="0" y1="200" x2="12" y2="200" stroke="currentColor" strokeWidth="1" opacity="0.75" />
          <line x1="388" y1="200" x2="400" y2="200" stroke="currentColor" strokeWidth="1" opacity="0.75" />
          <path d="M 54 68 A 196 196 0 0 1 112 24" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
          <path d="M 288 376 A 196 196 0 0 0 346 332" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
        </svg>
        <span className="orb-bracket orb-bracket-tl" />
        <span className="orb-bracket orb-bracket-tr" />
        <span className="orb-bracket orb-bracket-bl" />
        <span className="orb-bracket orb-bracket-br" />
        <span className="orb-coord" ref={coordRef}>
          79.0°E  22.0°N
        </span>
      </div>
    </div>
  )
}
