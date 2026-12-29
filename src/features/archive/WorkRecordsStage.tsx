import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { FEATURED_WORK as f } from '../../config/content'
import remi from '../../assets/work/0.webp'
import { smooth, type WorkFocus } from '../globe/signal'
import { seg } from '../opening/motion'

export interface WorkRecordsHandle {
  applyProgress: (p: number, exit: number, focus: WorkFocus) => void
}
type Props = { reducedMotion: boolean }
export const WorkRecordsStage = forwardRef<WorkRecordsHandle, Props>(function WorkRecordsStage(
  { reducedMotion },
  ref,
) {
  const stage = useRef<HTMLElement>(null)
  const [load, setLoad] = useState(false)
  const [enabled, setEnabled] = useState(false)
  useImperativeHandle(ref, () => ({
    applyProgress(p, exit, focus) {
      const root = stage.current!
      const open = focus.approach
      const show = open > 0 && exit < 1
      root.style.visibility = show ? 'visible' : 'hidden'
      setEnabled(open === 1 && exit < 0.1)
      if (p > 0) setLoad(true)
      if (show) {
        // Track the red point inside the existing ReMi print as it grows
        // from the last orbit. Bring the text in only after the image opens.
        const ink = reducedMotion ? 1 : smooth(seg(p, 0.133, 0.18))
        root.style.opacity = String(smooth(seg(open, 0, 0.68)))
        root.style.transform = exit ? `scale(${1 - exit * 0.08})` : 'none'
        const depth = root.querySelector<HTMLElement>('.depth')!
        depth.style.transformOrigin = `calc(55% + ${focus.width * 0.156}px) calc(47% - ${focus.width * 0.36 / 1.6}px)`
        depth.style.transform = open === 1 ? 'none' :
          `translate(${(open - 1) * focus.width * 0.156}px, ${(1 - open) * focus.width * 0.36 / 1.6}px) scale(${0.23 + 0.77 * open})`
        root.style.clipPath = open === 1 ? 'none' :
          `circle(${2 + open * 94}vmax at ${focus.x}px ${focus.y}px)`
        root.style.setProperty('--ink', String(ink * (1 - smooth(seg(exit, 0, 0.31)))))
      }
    },
  }))
  return (
    <section
      className="records"
      data-records-stage
      ref={stage}
      aria-label="Work records"
      inert={!enabled}
      aria-hidden={!enabled}
    >
      <div className="depth" aria-hidden="true">
        <div className="print remi">{load && <img alt="" src={remi} />}</div>
      </div>
      <article className="work-copy remi">
        <div>
          01　/　{f.type}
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
      <span className="concept">CONCEPT ART</span>
    </section>
  )
})
