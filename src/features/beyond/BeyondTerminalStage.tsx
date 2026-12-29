import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { INTEREST_ENTRIES as items } from '../../config/content'
import { plates } from '../../config/art'
import { liquidDrag } from './LiquidDrag'

export interface BeyondTerminalHandle {
  applyProgress: (p: number, close?: number) => void
  pause: () => void
}
export const BeyondTerminalStage = forwardRef<BeyondTerminalHandle, { reducedMotion: boolean }>(
  function BeyondTerminalStage({ reducedMotion }, ref) {
    const root = useRef<HTMLElement>(null),
      strip = useRef<HTMLDivElement>(null)
    const motion = useRef<ReturnType<typeof liquidDrag> | null>(null)
    const [inView, setInView] = useState(false)
    const [index, setIndex] = useState(0),
      [shown, setShown] = useState(false),
      [loaded, setLoaded] = useState(false)
    const current = useRef(0)
    function select(i: number) {
      current.current = i
      setIndex(i)
    }
    useImperativeHandle(ref, () => ({
      applyProgress(p, close = 0) {
        const gate = reducedMotion ? Number(p >= 0.1) : Math.min(1, Math.max(0, (p - 0.09) / 0.11))
        const stage = root.current!
        if (p > 0) setLoaded(true)
        setInView(gate > 0 && close < 1)
        setShown(gate === 1 && close === 0)
        stage.style.visibility = gate && close < 1 ? 'visible' : 'hidden'
        stage.style.clipPath = close
          ? `circle(${(1 - close) * 72}vmax at 50% 50%)`
          : gate === 1
            ? 'none'
            : `inset(${48 * (1 - gate ** 0.75)}% 0 round 50% ${(1 - gate) * 5}%)`
      },
      pause() {
        motion.current?.stop()
        select(0)
      },
    }))
    useLayoutEffect(() => {
      if (!inView) return
      const api = liquidDrag(strip.current!, current.current, reducedMotion, select)
      motion.current = api
      return () => {
        api.stop()
        api.dispose()
        motion.current = null
      }
    }, [inView, reducedMotion])
    useLayoutEffect(() => {
      if (!shown) {
        motion.current?.stop()
        return
      }
      const key = (e: KeyboardEvent) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          motion.current?.go(current.current + (e.key === 'ArrowLeft' ? -1 : 1))
        }
      }
      window.addEventListener('keydown', key)
      return () => window.removeEventListener('keydown', key)
    }, [shown, reducedMotion])
    const item = items[index]
    return (
      <section ref={root} className="beyond" aria-label="Interests" inert={!shown} aria-hidden={!shown}>
        <div className={'ghost ' + item.id} aria-hidden="true" key={item.id}>
          {item.title}
        </div>
        <div ref={strip} className="strip" aria-hidden="true">
          <svg width="0" height="0">
            <defs>
              {items.map((it, i) => (
                <clipPath id={'film' + i} key={it.id} clipPathUnits="objectBoundingBox">
                  <path d="M0 0H1V1H0Z" />
                </clipPath>
              ))}
            </defs>
          </svg>
          {items.map((it, i) => (
            <figure
              key={it.id}
              className={it.id}
              style={{ transform: `translate(-50%,-50%) translateX(${i * 100}%)` }}
            >
              <div style={{ clipPath: `url(#film${i})` }}>
                {loaded && <img draggable={false} alt="" src={plates[it.id]} />}
              </div>
            </figure>
          ))}
        </div>
        <div className="caption" aria-live="polite">
          <div key={index}>
            <h2>{item.title}</h2>
            <p>{item.observation}</p>
          </div>
          <nav aria-label="Select interest">
            <button
              aria-label="Previous interest"
              aria-disabled={!index}
              onClick={() => motion.current?.go(index - 1)}
            >
              ←
            </button>
            <span>{item.index} / 06</span>
            <button
              aria-label="Next interest"
              aria-disabled={index === items.length - 1}
              onClick={() => motion.current?.go(index + 1)}
            >
              →
            </button>
          </nav>
        </div>
        <div className="credit">DRAG ↔　/　AI ILLUSTRATIONS</div>
      </section>
    )
  },
)
