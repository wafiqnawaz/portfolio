import { useCallback, useRef, type RefObject } from 'react'
import type { GlobeState } from '../globe/globeScene'
import type { OpeningHandoffState } from './handoff'
import { easeOut, easeInOut, mix, seg } from './motion'

export function useIndiaOverlay(
  scrollProgressRef: RefObject<number>,
  handoffRef: RefObject<OpeningHandoffState>,
) {
  const markerGroupRef = useRef<SVGGElement>(null)
  const markerRingRef = useRef<SVGCircleElement>(null)
  const markerLabelRef = useRef<SVGGElement>(null)
  const leaderPathRef = useRef<SVGPathElement>(null)
  const leaderDotRef = useRef<SVGCircleElement>(null)
  // Keep India marker & leader line pixel-locked to projected geographic coordinates
  const syncMarkerOverlay = useCallback((gState: Readonly<GlobeState>) => {
    const p = scrollProgressRef.current
    const anchor = gState.indiaScreen
    if (!p && !handoffRef.current.indiaAnchor.markerActive && markerGroupRef.current?.style.opacity === '0')
      return
    const w = document.documentElement.clientWidth
    const h = window.innerHeight

    const markerIn = easeOut(seg(p, 0.01, 0.16))
    const markerActive = p > 0 && p < 0.47 && anchor.visible
    handoffRef.current.indiaAnchor.markerActive = markerActive

    if (markerGroupRef.current) {
      // Quietly fade bright red ring once subject copy settles over left column so it never obscures text
      const textHoldFade = 1 - seg(p, 0.41, 0.47)
      markerGroupRef.current.style.opacity = markerActive ? String(markerIn * textHoldFade) : '0'
      markerGroupRef.current.setAttribute(
        'transform',
        `translate(${anchor.x.toFixed(2)} ${anchor.y.toFixed(2)})`,
      )
    }

    // Single segmented identification ring: expands once 0.8x -> 1.25x, scroll-driven & reversible
    if (markerRingRef.current) {
      const ringProgress = easeOut(seg(p, 0.02, 0.18))
      const iris = gState.aperture
      const ringScale = Math.max(mix(0.8, 1.25, ringProgress), (iris.right - iris.left) / 36)
      markerRingRef.current.setAttribute('transform', `scale(${ringScale.toFixed(3)})`)
    }

    // Extend the leader away from the geographic anchor, then yield to the iris.
    const leaderDraw = easeInOut(seg(p, 0.08, 0.28))
    const leaderFade = 1 - easeInOut(seg(p, 0.36, 0.415))
    const seedX = anchor.x + w * 0.105
    const seedY = anchor.y - h * 0.085
    const elbowX = anchor.x + h * 0.085
    if (markerLabelRef.current) {
      markerLabelRef.current.style.opacity = String(easeOut(seg(p, 0.2, 0.29)) * leaderFade)
      markerLabelRef.current.setAttribute(
        'transform',
        `translate(${seedX - anchor.x + 12} ${seedY - anchor.y + 6})`,
      )
    }
    if (leaderPathRef.current) {
      if (markerActive && leaderDraw > 0.005 && leaderFade > 0.005) {
        const d = `M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} L ${elbowX.toFixed(1)} ${seedY.toFixed(1)} L ${seedX.toFixed(1)} ${seedY.toFixed(1)}`
        leaderPathRef.current.setAttribute('d', d)
        const len = Math.hypot(elbowX - anchor.x, seedY - anchor.y) + Math.abs(seedX - elbowX)
        leaderPathRef.current.setAttribute('stroke-dasharray', `${len.toFixed(1)}`)
        leaderPathRef.current.setAttribute('stroke-dashoffset', `${((1 - leaderDraw) * len).toFixed(1)}`)
        leaderPathRef.current.style.opacity = String(leaderFade)
      } else {
        leaderPathRef.current.style.opacity = '0'
      }
    }
    if (leaderDotRef.current) {
      leaderDotRef.current.setAttribute('cx', seedX.toFixed(1))
      leaderDotRef.current.setAttribute('cy', seedY.toFixed(1))
      leaderDotRef.current.style.opacity = String(markerActive && leaderDraw > 0.9 ? leaderFade : 0)
    }
  }, [])

  const marker = (
    <svg className="geo-marker-overlay" data-india-marker-layer aria-hidden="true">
      <path ref={leaderPathRef} className="geo-leader-line" fill="none" />
      <circle ref={leaderDotRef} className="geo-leader-seed" r="2.5" />

      <g ref={markerGroupRef} className="geo-marker-group">
        {/* Segmented identification ring (0.8x -> 1.25x scroll-driven, reversible) */}
        <circle
          ref={markerRingRef}
          className="geo-id-ring"
          r="18"
          fill="none"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          strokeDasharray="16 12"
        />
        {/* Core Signal Red geographic dot (7px diameter) */}
        <circle className="geo-dot-core" r="3.5" />

        <g ref={markerLabelRef} className="geo-label-group">
          <text className="geo-label-primary">INDIA</text>
        </g>
      </g>
    </svg>
  )

  return { syncMarkerOverlay, marker }
}
