import { useLayoutEffect, useRef, useState } from 'react'
import { attachDock, type DockEntrance } from './dockMotion'
import type { ActiveChapter } from './handoff'
import './liquidDock.css'

// Original outlines on the same 24-unit grid and stroke weight.
const icons: Record<ActiveChapter, string> = {
  '00 / LOOK CLOSER': 'M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-4v-8H9v8H5a2 2 0 0 1-2-2Z',
  '01 / SUBJECT IDENTIFIED': 'M16.1 7.1a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0ZM4 21a8 7 0 0 1 16 0',
  '02 / WORK RECORDS': 'M8 7V5q0-2 2-2h4q2 0 2 2v2M4.5 7h15q2 0 2 2v9.5q0 2-2 2h-15q-2 0-2-2V9q0-2 2-2ZM2.5 12q9.5 4 19 0M12 13v2',
  '03 / THE ARCHIVE': 'M3 4h18v4.5H3ZM4.5 8.5V19q0 2 2 2h11q2 0 2-2V8.5M10 13h4',
  '04 / BEYOND THE TERMINAL': 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM16.5 7.5l-3 6-6 3 3-6Z',
  '05 / OPEN CHANNEL': 'M5 5h14a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 19H5a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 5 5ZM3 7l9 6.5L21 7',
}

interface DockProps {
  chapters: readonly (readonly [ActiveChapter, string, number])[]
  chapter: ActiveChapter
  entrance: DockEntrance
  reduced: boolean
  jump: (vh: number) => void
}

export function LiquidDock({ chapters, chapter, entrance, reduced, jump }: DockProps) {
  const initial = useRef(entrance)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const motion = useRef<ReturnType<typeof attachDock> | null>(null)
  const [open, setOpen] = useState(false)
  const active = chapters.findIndex(([id]) => id === chapter)

  function close() {
    setOpen(false)
    toggle.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    if (reduced) initial.current = 'immediate'
    const dock = attachDock(root.current!, reduced, initial.current)
    motion.current = dock
    return () => dock.dispose()
  }, [reduced])

  useLayoutEffect(() => {
    motion.current?.select(active)
  }, [active, reduced])

  useLayoutEffect(() => {
    motion.current?.expand(open)
    if (!open) return
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }
    const scroll = (event: WheelEvent) => {
      if (event.ctrlKey) return
      const nav = root.current!.querySelector('nav')!
      if (nav.hasAttribute('data-lenis-prevent') && nav.contains(event.target as Node)) return
      close()
    }
    const start = window.scrollY
    const moved = () => {
      if (Math.abs(window.scrollY - start) > 6) close()
    }
    const listeners = new AbortController()
    const options = { signal: listeners.signal, capture: true }
    document.addEventListener('pointerdown', outside, options)
    document.addEventListener('focusin', outside, options)
    document.addEventListener('keydown', key, options)
    window.addEventListener('wheel', scroll, { ...options, passive: true })
    window.addEventListener('scroll', moved, { signal: listeners.signal })
    return () => listeners.abort()
  }, [open, reduced])

  return (
    <div className="liquid-dock" ref={root} data-open={open}>
      <svg aria-hidden="true" width="1" height="1">
        <defs>
          <path id="dock-skin" />
          <clipPath id="dock-inside"><use href="#dock-skin" /></clipPath>
          <clipPath id="dock-lens"><use href="#dock-skin" transform="translate(40 40)" /></clipPath>
          <linearGradient id="dock-rim" x1=".05" y1="0" x2=".95" y2="1">
            <stop stopColor="var(--snow-white)" />
            <stop offset=".22" stopColor="var(--glint)" stopOpacity=".38" />
            <stop offset=".48" stopColor="var(--glint)" stopOpacity=".18" />
            <stop offset=".76" stopColor="var(--glint)" stopOpacity=".4" />
            <stop offset="1" stopColor="var(--snow-white)" />
          </linearGradient>
          <radialGradient id="dock-key" cx=".26" cy=".095" r=".62" gradientTransform="matrix(1 -.35 .1 .24 0 .17)">
            <stop stopColor="var(--snow-white)" stopOpacity=".68" />
            <stop offset=".35" stopColor="var(--snow-white)" stopOpacity=".18" />
            <stop offset=".8" stopColor="var(--snow-white)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <use href="#dock-skin" fill="var(--water)" fillOpacity=".61" />
        <g clipPath="url(#dock-inside)">
          <use href="#dock-skin" fill="url(#dock-key)" opacity="var(--reflection)" />
          <use href="#dock-skin" fill="none" stroke="url(#dock-rim)" strokeWidth="7" opacity=".42" filter="blur(2px)" />
          <use href="#dock-skin" transform="translate(1.3 1.6)" fill="none" stroke="var(--snow-white)" strokeWidth=".85" opacity=".46" />
        </g>
        <use href="#dock-skin" fill="none" stroke="url(#dock-rim)" strokeWidth=".9" />
      </svg>
      <button ref={toggle} type="button" className="dock-toggle"
        aria-expanded={open} aria-controls="dock-chapters"
        aria-label={open ? 'Close chapters' : 'Explore chapters'}
        onClick={event => {
          if (event.detail && motion.current?.dragged()) return
          setOpen(value => !value)
        }}>
        <i aria-hidden="true" />
        <span className="dock-tip" aria-hidden="true">Explore chapters</span>
      </button>
      <nav id="dock-chapters" aria-label="Chapters" inert={!open} aria-hidden={!open}>
        <i aria-hidden="true" />
        {chapters.map(([id, name, vh]) =>
          <button type="button" key={id} aria-label={name} aria-current={chapter === id ? 'location' : undefined}
            onClick={() => { close(); jump(vh) }}>
            <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
              <path d={icons[id]} />
            </svg>
            <span className="dock-tip" aria-hidden="true">{name}</span>
          </button>
        )}
      </nav>
    </div>
  )
}
