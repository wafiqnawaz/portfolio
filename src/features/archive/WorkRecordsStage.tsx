import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ARCHIVE_FILES as files } from '../../config/content'
import { RECORDS_SCROLL_CONFIG } from '../../config/briefing'
import { cursor, layout, art } from './DepthCarousel'
import { smooth, type WorkFocus } from '../globe/signal'
import { seg } from '../opening/motion'

export interface WorkRecordsHandle {
  applyProgress: (p: number, exit: number, focus: WorkFocus) => number
}
type Props = { onSelectRecord: (i: number) => void; reducedMotion: boolean }
export const WorkRecordsStage = forwardRef<WorkRecordsHandle, Props>(function WorkRecordsStage(
  { onSelectRecord, reducedMotion },
  ref,
) {
  const stage = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const [load, setLoad] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const index = useRef(0)
  useImperativeHandle(ref, () => ({
    applyProgress(p, exit, focus) {
      const root = stage.current!
      const open = focus.approach
      const show = open > 0 && exit < 1
      root.style.visibility = show ? 'visible' : 'hidden'
      setEnabled(open === 1 && exit < 0.1)
      if (p > 0) setLoad(true)
      if (show) {
        const pos = reducedMotion ? Math.round(cursor(p)) : cursor(p)
        index.current = Math.round(pos)
        setActive(index.current)
        // Track the red point inside the existing ReMi print as it grows
        // from the last orbit. Bring the text in only after the image opens.
        const ink = reducedMotion ? 1 : smooth(seg(p, 0.133, 0.18))
        root.style.opacity = String(smooth(seg(open, 0, 0.68)))
        root.style.transform = exit ? `scaleY(${1 - exit * 0.965})` : 'none'
        const depth = root.querySelector<HTMLElement>('.depth')!
        depth.style.transformOrigin = `calc(55% + ${focus.width * 0.156}px) calc(47% - ${focus.width * 0.36 / 1.6}px)`
        depth.style.transform = open === 1 ? 'none' :
          `translate(${(open - 1) * focus.width * 0.156}px, ${(1 - open) * focus.width * 0.36 / 1.6}px) scale(${0.23 + 0.77 * open})`
        root.style.clipPath = open === 1 ? 'none' :
          `circle(${2 + open * 94}vmax at ${focus.x}px ${focus.y}px)`
        root.querySelectorAll<HTMLElement>('.print').forEach((el, i) => layout(el, i, pos))
        root.style.setProperty(
          '--ink',
          String(ink * Math.max(0, 1 - 1.99 * Math.abs(pos - index.current)) * (1 - exit)),
        )
      }
      return index.current
    },
  }))
  useEffect(() => {
    if (!enabled) return
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        const i = Math.max(0, Math.min(files.length - 1, index.current + (e.key === 'ArrowRight' ? 1 : -1)))
        stage.current?.querySelectorAll('button')[i]?.focus({ preventScroll: true })
        onSelectRecord(i)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [enabled, onSelectRecord])
  const f = files[active]
  return (
    <section
      className="records"
      data-records-stage
      ref={stage}
      aria-label="Work records"
      inert={!enabled}
      aria-hidden={!enabled}
    >
      <div
        className="depth"
        aria-hidden="true"
        style={{ perspective: RECORDS_SCROLL_CONFIG.perspectivePx }}
      >
        {files.map((item) => (
          <div className={'print ' + item.id} key={item.id}>
            {item.isPlaceholder ? <span>?</span> : load && <img alt="" src={art[item.id]} />}
          </div>
        ))}
      </div>
      <article className={'work-copy ' + f.id} aria-live="polite">
        <div>
          {f.index}　/　{f.type}
        </div>
        <h2>{f.title}</h2>
        <p>{f.overview}</p>
        <p>{f.question}</p>
        {f.link && (
          <a href={f.link.url} target="_blank" rel="noopener noreferrer">
            {f.link.label} ↗
          </a>
        )}
      </article>
      {!f.isPlaceholder && <span className="concept">CONCEPT ART</span>}
      <nav aria-label="Select work">
        {files.map((item, i) => (
          <button
            key={item.id}
            aria-current={i === active ? 'true' : undefined}
            onClick={() => onSelectRecord(i)}
          >
            {item.shortTab.slice(5)}
          </button>
        ))}
      </nav>
    </section>
  )
})
