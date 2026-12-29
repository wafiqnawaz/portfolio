import { lazy, Suspense, forwardRef, useImperativeHandle, useState, useRef } from 'react'
import { CONTACTS } from '../../config/content'
import { FlipCard } from './FlipCard'
import './contact.css'
const GradientASCII = lazy(() => import('./GradientASCII'))
export type ChannelHandle = { applyProgress: (p: number) => void }

export const OpenChannel = forwardRef<
  ChannelHandle,
  { reduce: boolean; replay: () => void; webgl: boolean }
>(function OpenChannel({ reduce, replay, webgl }, ref) {
  const root = useRef<HTMLElement>(null)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  useImperativeHandle(ref, () => ({
    applyProgress(p) {
      const t = reduce ? Number(p >= 0.22) : Math.max(0, Math.min(1, (p - 0.22) / 0.33))
      root.current!.style.setProperty('--light', String(1 - (1 - t) ** 3))
      root.current!.style.visibility = t ? 'visible' : 'hidden'
      setMounted(t > 0)
      setReady(t > 0.8)
    },
  }))
  return (
    <section ref={root} className="channel" aria-label="Open channel" inert={!ready} aria-hidden={!ready}>
      {mounted && (
        <>
          <div className="eclipse" aria-hidden="true">
            {webgl && !reduce && (
              <Suspense fallback={null}>
                <GradientASCII
                  colors={['#020304', '#EEF4F8']}
                  shape="eclipse"
                  characters=" .:·+o*"
                  cellSize={18}
                  density={0.55}
                  glyphOpacity={0.22}
                  gradientOpacity={0.14}
                  glow={0.05}
                  flow={0.25}
                  speed={0.3}
                  flicker={0.05}
                  scrambleRadius={0.06}
                  clickEffect="none"
                  intro={false}
                  fontFamily="IBM Plex Mono"
                />
              </Suspense>
            )}
          </div>
          <div className="contact-center">
            <FlipCard reduce={reduce} />
            <address>
              {CONTACTS.map((c) =>
                c.href ? (
                  <a key={c.id} href={c.href}>
                    {c.id === 'github'
                      ? 'GitHub ↗'
                      : c.id === 'linkedin'
                        ? 'LinkedIn / ' + c.value
                        : c.value}
                  </a>
                ) : (
                  <span key={c.id}>LinkedIn / {c.value}</span>
                ),
              )}
            </address>
            <button className="again" onClick={replay}>
              ↺　REPLAY BRIEFING
            </button>
          </div>
        </>
      )}
    </section>
  )
})
