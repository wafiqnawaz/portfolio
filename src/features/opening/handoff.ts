import type gsap from 'gsap'
import type { ScrollTrigger } from 'gsap/ScrollTrigger'
import { INDIA_HANDOFF_COORDS, RECORDS_SCROLL_CONFIG, SUBJECT_SCROLL_CONFIG } from '../../config/briefing'
import type { GlobeController } from '../globe/globeScene'

export type OpeningPhase = 'initializing' | 'liquid' | 'morph' | 'globe' | 'ready'
export type ActiveChapter =
  | '00 / LOOK CLOSER'
  | '01 / SUBJECT IDENTIFIED'
  | '02 / WORK RECORDS'
  | '03 / BEYOND THE TERMINAL'
  | '04 / OPEN CHANNEL'

export interface OpeningHandoffState {
  readonly milestone: '05'
  phase: OpeningPhase
  chapter: ActiveChapter
  scrollProgress: number
  m02Progress: number
  m03Progress: number
  m04Progress: number
  m05Progress: number
  activeRecordIndex: number
  skipped: boolean
  reducedMotion: boolean
  rendererMode: 'webgl' | 'canvas-fallback'
  indiaAnchor: {
    readonly lon: number
    readonly lat: number
    readonly label: string
    readonly sublabel: string
    markerActive: boolean
  }
  timeline: gsap.core.Timeline | null
  scrollTrigger: ScrollTrigger | null
  globe: GlobeController | null
  stageElement: HTMLElement | null
  claimGlobeForScroll: () => void
  releaseGlobeToIdle: () => void
  jump: (y: number, instant?: boolean) => void
  scrollToSubject: () => void
  scrollToRecord: (index: number) => void
}

declare global {
  interface Window {
    __WAFIQ_OPENING_HANDOFF__?: OpeningHandoffState
  }
}

function getTravelPx(): number {
  return (
    ((SUBJECT_SCROLL_CONFIG.scrollSegmentVh + RECORDS_SCROLL_CONFIG.scrollSegmentVh) / 100) *
    window.innerHeight
  )
}

export function createOpeningHandoff(): OpeningHandoffState {
  const handoff: OpeningHandoffState = {
    milestone: '05',
    phase: 'initializing',
    chapter: '00 / LOOK CLOSER',
    scrollProgress: 0,
    m02Progress: 0,
    m03Progress: 0,
    m04Progress: 0,
    m05Progress: 0,
    activeRecordIndex: 0,
    skipped: false,
    reducedMotion: false,
    rendererMode: 'webgl',
    indiaAnchor: { ...INDIA_HANDOFF_COORDS, markerActive: false },
    timeline: null,
    scrollTrigger: null,
    globe: null,
    stageElement: null,
    claimGlobeForScroll() {
      handoff.globe?.setDriftEnabled(false)
    },
    releaseGlobeToIdle() {
      if (!handoff.reducedMotion && handoff.phase === 'ready' && handoff.scrollProgress < 0.002) {
        handoff.globe?.setDriftEnabled(true)
      }
    },
    jump() {},
    scrollToSubject() {
      const target = (SUBJECT_SCROLL_CONFIG.scrollSegmentVh / 100) * window.innerHeight
      handoff.jump(Math.max(0, Math.round(target)))
    },
    scrollToRecord(index: number) {
      const clamped = Math.max(0, Math.min(RECORDS_SCROLL_CONFIG.recordHoldCenters.length - 1, index))
      const localP = RECORDS_SCROLL_CONFIG.recordHoldCenters[clamped]
      const m02Px = (SUBJECT_SCROLL_CONFIG.scrollSegmentVh / 100) * window.innerHeight
      const m03Px = (RECORDS_SCROLL_CONFIG.scrollSegmentVh / 100) * window.innerHeight
      const target = m02Px + localP * m03Px
      handoff.jump(Math.max(0, Math.min(Math.round(getTravelPx()), Math.round(target))))
    },
  }
  return handoff
}
