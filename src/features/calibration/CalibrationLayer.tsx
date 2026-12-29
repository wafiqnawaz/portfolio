import { useMemo } from 'react'

interface CalibrationLayerProps {
  viewportLabel: string
  rendererLabel: 'WEBGL' | 'CANVAS FALLBACK'
  interfaceStatus: 'INITIALIZING' | 'READY'
  sessionStatus: 'WAITING' | 'INITIALIZING' | 'READY'
}

interface TickSpec {
  pos: number
  len: number
  major?: boolean
  accent?: boolean
}

/**
 * Deterministic irregularly spaced vernier-style measurement ticks (0..100%).
 * Designed intentionally like an optical calibration bench — not a uniform graph grid.
 */
const HORIZONTAL_TICKS: TickSpec[] = [
  { pos: 3.2, len: 10, major: true },
  { pos: 4.1, len: 5 },
  { pos: 6.8, len: 7 },
  { pos: 11.5, len: 12, major: true },
  { pos: 12.2, len: 5 },
  { pos: 13.0, len: 5 },
  { pos: 18.4, len: 6 },
  { pos: 24.0, len: 14, major: true },
  { pos: 25.1, len: 4 },
  { pos: 31.6, len: 8 },
  { pos: 37.9, len: 5 },
  { pos: 39.2, len: 9 },
  { pos: 43.5, len: 5 },
  { pos: 47.2, len: 6 },
  { pos: 50.0, len: 16, major: true, accent: true },
  { pos: 52.8, len: 6 },
  { pos: 56.5, len: 5 },
  { pos: 60.8, len: 9 },
  { pos: 62.1, len: 5 },
  { pos: 68.4, len: 8 },
  { pos: 74.9, len: 4 },
  { pos: 76.0, len: 14, major: true },
  { pos: 81.6, len: 6 },
  { pos: 87.0, len: 5 },
  { pos: 87.8, len: 5 },
  { pos: 88.5, len: 12, major: true },
  { pos: 93.2, len: 7 },
  { pos: 95.9, len: 5 },
  { pos: 96.8, len: 10, major: true },
]

const VERTICAL_TICKS: TickSpec[] = [
  { pos: 6.0, len: 10, major: true },
  { pos: 7.4, len: 5 },
  { pos: 14.2, len: 6 },
  { pos: 20.5, len: 12, major: true },
  { pos: 22.0, len: 5 },
  { pos: 29.8, len: 7 },
  { pos: 36.2, len: 5 },
  { pos: 37.8, len: 9 },
  { pos: 44.6, len: 5 },
  { pos: 50.0, len: 16, major: true, accent: true },
  { pos: 55.4, len: 5 },
  { pos: 62.2, len: 9 },
  { pos: 63.8, len: 5 },
  { pos: 70.2, len: 7 },
  { pos: 78.0, len: 5 },
  { pos: 79.5, len: 12, major: true },
  { pos: 85.8, len: 6 },
  { pos: 92.6, len: 5 },
  { pos: 94.0, len: 10, major: true },
]

/** Polar ring degree tick marks around the central optical reticle (irregular optical clusters). */
const RING_TICK_ANGLES = [
  0, 5, 10, 22, 30, 45, 60, 78, 85, 90, 95, 102, 120, 135, 150, 168,
  180, 185, 190, 202, 210, 225, 240, 258, 265, 270, 275, 282, 300, 315, 330, 348,
]

function RegistrationTarget({ className, band }: { className: string; band: string }) {
  return (
    <svg
      className={`cal-reg-mark ${className}`}
      data-cal-band={band}
      viewBox="0 0 28 28"
      width="28"
      height="28"
      fill="none"
    >
      <circle cx="14" cy="14" r="6" stroke="currentColor" strokeWidth="1" opacity="0.65" />
      <line x1="14" y1="0" x2="14" y2="9" stroke="currentColor" strokeWidth="1" />
      <line x1="14" y1="19" x2="14" y2="28" stroke="currentColor" strokeWidth="1" />
      <line x1="0" y1="14" x2="9" y2="14" stroke="currentColor" strokeWidth="1" />
      <line x1="19" y1="14" x2="28" y2="14" stroke="currentColor" strokeWidth="1" />
      <rect x="13" y="13" width="2" height="2" fill="currentColor" />
    </svg>
  )
}

/**
 * Milestone 01.2 — Minimal Cinematic Interface Calibration Instrument.
 * Near-black field (#020304), Snow White drafting linework, Signal Red scan line,
 * irregular measurement ticks, optical registration marks, and max 4 edge readouts.
 * No dashboard cards, parameter tables, or oversized INITIALIZING banner.
 */
export function CalibrationLayer({
  viewportLabel,
  rendererLabel,
  interfaceStatus,
  sessionStatus,
}: CalibrationLayerProps) {
  const ringTickCoords = useMemo(
    () =>
      RING_TICK_ANGLES.map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180
        const isCardinal = deg % 90 === 0
        const isMajor = deg % 30 === 0
        const r1 = 176
        const r2 = isCardinal ? 196 : isMajor ? 189 : 183
        return {
          deg,
          isCardinal,
          x1: (220 + Math.cos(rad) * r1).toFixed(2),
          y1: (220 + Math.sin(rad) * r1).toFixed(2),
          x2: (220 + Math.cos(rad) * r2).toFixed(2),
          y2: (220 + Math.sin(rad) * r2).toFixed(2),
        }
      }),
    [],
  )

  return (
    <div className="cal-stage" data-cal-stage aria-hidden="true">
      {/* Near-black calibration field (#020304) fading out as Polar Night + Earth emerge */}
      <div className="cal-void" data-cal-void />

      {/* Outer rectangular drafting frame with irregular measurement ticks & 4 corner brackets */}
      <div className="cal-frame" data-cal-frame>
        <span className="cf-edge cf-edge-t" data-cal-edge />
        <span className="cf-edge cf-edge-b" data-cal-edge />
        <span className="cf-edge cf-edge-l" data-cal-edge />
        <span className="cf-edge cf-edge-r" data-cal-edge />

        {/* Corner registration brackets */}
        <span className="cf-bracket cf-br-tl" data-cal-corner />
        <span className="cf-bracket cf-br-tr" data-cal-corner />
        <span className="cf-bracket cf-br-bl" data-cal-corner />
        <span className="cf-bracket cf-br-br" data-cal-corner />

        {/* Irregular top & bottom vernier ticks */}
        <div className="cf-ruler cf-ruler-t" data-cal-ticks>
          {HORIZONTAL_TICKS.map((t, idx) => (
            <span
              key={idx}
              className={`cf-tick ${t.major ? 'is-major' : ''} ${t.accent ? 'is-accent' : ''}`}
              style={{ left: `${t.pos}%`, height: `${t.len}px` }}
            />
          ))}
        </div>
        <div className="cf-ruler cf-ruler-b" data-cal-ticks>
          {HORIZONTAL_TICKS.map((t, idx) => (
            <span
              key={idx}
              className={`cf-tick ${t.major ? 'is-major' : ''} ${t.accent ? 'is-accent' : ''}`}
              style={{ left: `${t.pos}%`, height: `${t.len}px` }}
            />
          ))}
        </div>

        {/* Irregular left & right vernier ticks */}
        <div className="cf-ruler cf-ruler-l" data-cal-ticks>
          {VERTICAL_TICKS.map((t, idx) => (
            <span
              key={idx}
              className={`cf-tick-v ${t.major ? 'is-major' : ''} ${t.accent ? 'is-accent' : ''}`}
              style={{ top: `${t.pos}%`, width: `${t.len}px` }}
            />
          ))}
        </div>
        <div className="cf-ruler cf-ruler-r" data-cal-ticks>
          {VERTICAL_TICKS.map((t, idx) => (
            <span
              key={idx}
              className={`cf-tick-v ${t.major ? 'is-major' : ''} ${t.accent ? 'is-accent' : ''}`}
              style={{ top: `${t.pos}%`, width: `${t.len}px` }}
            />
          ))}
        </div>

        {/* Edge-to-edge optical reference hairlines (broken around central aperture) */}
        <span className="cf-axis cf-axis-h-l" data-cal-axis />
        <span className="cf-axis cf-axis-h-r" data-cal-axis />
        <span className="cf-axis cf-axis-v-t" data-cal-axis />
        <span className="cf-axis cf-axis-v-b" data-cal-axis />

        {/* Subtle geometric solid index blocks that assemble as the scan crosses */}
        <span className="cal-block cal-block-tl" data-cal-band="top" />
        <span className="cal-block cal-block-tr" data-cal-band="top" />
        <span className="cal-block cal-block-ml" data-cal-band="mid" />
        <span className="cal-block cal-block-mr" data-cal-band="mid" />
        <span className="cal-block cal-block-bl" data-cal-band="low" />
        <span className="cal-block cal-block-br" data-cal-band="low" />

        {/* Signal Red micro registration accents */}
        <span className="cal-pip cal-pip-l" data-cal-band="mid" />
        <span className="cal-pip cal-pip-r" data-cal-band="mid" />
        <span className="cal-pip cal-pip-top" data-cal-band="top" />
      </div>

      {/* Flanking optical registration marks */}
      <RegistrationTarget className="reg-tl" band="top" />
      <RegistrationTarget className="reg-tr" band="top" />
      <RegistrationTarget className="reg-bl" band="low" />
      <RegistrationTarget className="reg-br" band="low" />

      {/* Reveal plane: secondary crisp fine framing outline revealed strictly behind the red scan line */}
      <div className="cal-scan-reveal" data-cal-scan-reveal>
        <div className="cal-inner-frame" />
        <span className="cal-band-rule cal-band-rule-1" />
        <span className="cal-band-rule cal-band-rule-2" />
      </div>

      {/* Prominent central geometric focus & registration housing (morphs into globe outer ring!) */}
      <div className="cal-optic-wrap" data-cal-optic>
        <svg className="cal-optic-svg" viewBox="0 0 440 440" fill="none">
          {/* Outer segmented housing arcs */}
          <path
            className="optic-arc"
            d="M 118 46 A 202 202 0 0 1 322 46"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.46"
          />
          <path
            className="optic-arc"
            d="M 394 118 A 202 202 0 0 1 394 322"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.46"
          />
          <path
            className="optic-arc"
            d="M 322 394 A 202 202 0 0 1 118 394"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.46"
          />
          <path
            className="optic-arc"
            d="M 46 322 A 202 202 0 0 1 46 118"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.46"
          />

          {/* Primary registration circle (aligns with globe outer measurement ring on morph) */}
          <circle
            className="optic-main-ring"
            cx="220"
            cy="220"
            r="176"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.62"
          />
          <circle
            cx="220"
            cy="220"
            r="152"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="2 8"
            opacity="0.34"
          />

          {/* Irregular degree calibration ticks */}
          <g className="optic-ticks">
            {ringTickCoords.map((tk) => (
              <line
                key={tk.deg}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                stroke={tk.isCardinal ? 'currentColor' : 'currentColor'}
                strokeWidth={tk.isCardinal ? 1.25 : 0.75}
                opacity={tk.isCardinal ? 0.9 : 0.42}
              />
            ))}
          </g>

          {/* Geometric framing box & inner aperture square */}
          <g className="optic-inner-geom" data-cal-inner-geom>
            <path
              d="M 134 152 L 134 134 L 152 134 M 288 134 L 306 134 L 306 152 M 306 288 L 306 306 L 288 306 M 152 306 L 134 306 L 134 288"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.72"
            />
            <rect
              x="184"
              y="184"
              width="72"
              height="72"
              stroke="currentColor"
              strokeWidth="0.75"
              opacity="0.45"
            />
            <line x1="220" y1="158" x2="220" y2="184" stroke="currentColor" strokeWidth="1" opacity="0.55" />
            <line x1="220" y1="256" x2="220" y2="282" stroke="currentColor" strokeWidth="1" opacity="0.55" />
            <line x1="158" y1="220" x2="184" y2="220" stroke="currentColor" strokeWidth="1" opacity="0.55" />
            <line x1="256" y1="220" x2="282" y2="220" stroke="currentColor" strokeWidth="1" opacity="0.55" />
            {/* Tiny center focus mark */}
            <circle cx="220" cy="220" r="10" stroke="currentColor" strokeWidth="0.75" opacity="0.5" />
            <rect x="218" y="218" width="4" height="4" fill="#E53935" data-cal-center-pip />
          </g>
        </svg>

        {/* Deliberate brief status beat between 1.80–2.35s */}
        <div className="cal-complete" data-cal-complete>
          <span className="cal-complete-bracket" />
          <span className="cal-complete-dot" />
          <span className="cal-complete-text">CALIBRATION COMPLETE</span>
          <span className="cal-complete-bracket" />
        </div>
      </div>

      {/* Single horizontal Signal Red scan line sweeping vertically top -> bottom */}
      <div className="cal-scanline" data-cal-scanline>
        <span className="cal-scanline-wash" />
        <span className="cal-scanline-bar" />
        <span className="cal-scanline-end cal-scanline-end-l" />
        <span className="cal-scanline-end cal-scanline-end-r" />
      </div>

      {/* MAXIMUM FOUR BORDER READOUTS (strictly aligned along edges) */}
      <div className="cal-readout cal-readout-tl" data-cal-readout="top">
        <span className="cr-key">INTERFACE</span>
        <span className="cr-sep">/</span>
        <span className="cr-val">{interfaceStatus}</span>
      </div>

      <div className="cal-readout cal-readout-tr" data-cal-readout="top">
        <span className="cr-key">VIEWPORT</span>
        <span className="cr-sep">/</span>
        <span className="cr-val">{viewportLabel}</span>
      </div>

      <div className="cal-readout cal-readout-bl" data-cal-readout="low">
        <span className="cr-key">RENDERER</span>
        <span className="cr-sep">/</span>
        <span className="cr-val">{rendererLabel}</span>
      </div>

      <div className="cal-readout cal-readout-br" data-cal-readout="low">
        <span className="cr-key">SESSION</span>
        <span className="cr-sep">/</span>
        <span className={`cr-val ${sessionStatus === 'READY' ? 'is-ready' : ''}`}>
          {sessionStatus}
        </span>
      </div>
    </div>
  )
}
