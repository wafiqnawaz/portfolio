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
  const markerBgRef = useRef<SVGRectElement>(null)
  const markerTitleRef = useRef<SVGTextElement>(null)
  const markerSubRef = useRef<SVGTextElement>(null)

  // Keep India marker & leader line pixel-locked to projected geographic coordinates
  const syncMarkerOverlay = useCallback((gState: Readonly<GlobeState>) => {
    const p = scrollProgressRef.current
    const anchor = gState.indiaScreen
    if (!p && !handoffRef.current.indiaAnchor.markerActive && markerGroupRef.current?.style.opacity === '0')
      return
    const w = document.documentElement.clientWidth
    const h = window.innerHeight

    const markerIn = easeOut(seg(p, 0.01, 0.16))
    const markerActive = p > 0 && p < 0.62 && anchor.visible
    handoffRef.current.indiaAnchor.markerActive = markerActive

    if (markerGroupRef.current) {
      // Quietly fade bright red ring once subject copy settles over left column so it never obscures text
      const textHoldFade = 1 - seg(p, 0.44, 0.62)
      markerGroupRef.current.style.opacity = markerActive ? String(markerIn * textHoldFade) : '0'
      markerGroupRef.current.setAttribute(
        'transform',
        `translate(${anchor.x.toFixed(2)} ${anchor.y.toFixed(2)})`,
      )
    }

    // Single segmented identification ring: expands once 0.8x -> 1.25x, scroll-driven & reversible
    if (markerRingRef.current) {
      const ringProgress = easeOut(seg(p, 0.02, 0.18))
      const ringScale = mix(0.8, 1.25, ringProgress)
      markerRingRef.current.setAttribute('transform', `scale(${ringScale.toFixed(3)})`)
    }

    // INDIA / SUBJECT REGION label settles cleanly and flips color strictly when inside Snow White aperture
    if (markerLabelRef.current) {
      const labelIn = easeOut(seg(p, 0.06, 0.2))
      const labelOut = 1 - easeInOut(seg(p, 0.56, 0.68))
      const shiftX = (1 - labelIn) * 8
      markerLabelRef.current.style.opacity = String(labelIn * labelOut)
      markerLabelRef.current.setAttribute('transform', `translate(${(22 + shiftX).toFixed(1)} -14)`)

      const ap = gState.aperture
      const labelInWhite =
        ap.active &&
        anchor.x + 18 >= ap.left &&
        anchor.x + 18 <= ap.right &&
        anchor.y - 18 >= ap.top &&
        anchor.y - 18 <= ap.bottom
      if (markerBgRef.current) {
        markerBgRef.current.setAttribute(
          'fill',
          labelInWhite ? 'rgba(238,244,248,0.96)' : 'rgba(2,3,4,0.9)',
        )
        markerBgRef.current.setAttribute(
          'stroke',
          labelInWhite ? 'rgba(2,3,4,0.18)' : 'rgba(238,244,248,0.22)',
        )
        markerBgRef.current.setAttribute('stroke-width', '1')
      }
      if (markerTitleRef.current) {
        markerTitleRef.current.setAttribute('fill', labelInWhite ? '#020304' : '#EEF4F8')
      }
      if (markerSubRef.current) {
        markerSubRef.current.setAttribute(
          'fill',
          labelInWhite ? 'rgba(2,3,4,0.82)' : 'rgba(238,244,248,0.82)',
        )
      }
    }

    // Thin red leader line extending from India anchor toward the white aperture origin
    const leaderDraw = easeInOut(seg(p, 0.18, 0.38))
    const leaderFade = 1 - easeInOut(seg(p, 0.56, 0.68))
    const seedX = w * 0.62
    const seedY = h * 0.44
    const elbowX = anchor.x + (seedX - anchor.x) * 0.48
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
          strokeDasharray="16 12"
        />
        {/* Core Signal Red geographic dot (7px diameter) */}
        <circle className="geo-dot-core" r="3.5" />

        <g ref={markerLabelRef} className="geo-label-group">
          <rect ref={markerBgRef} x="-8" y="-15" width="172" height="37" fill="rgba(2,3,4,0.82)" />
          <text ref={markerTitleRef} className="geo-label-primary" x="0" y="0">
            INDIA
          </text>
          <text ref={markerSubRef} className="geo-label-sub" x="0" y="15">
            SUBJECT REGION
          </text>
        </g>
      </g>
    </svg>
  )

  return { syncMarkerOverlay, marker }
}
