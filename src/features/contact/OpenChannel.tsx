import { lazy, Suspense, forwardRef, useImperativeHandle, useState, useRef } from 'react'
import { CONTACT_COPY, CONTACTS } from '../../config/content'
import { smooth } from '../globe/signal'
import { seg } from '../opening/motion'
import { FlipCard } from './FlipCard'
import './contact.css'
const GradientASCII = lazy(() => import('./GradientASCII'))

export type ChannelHandle = {
  applyTransition: (ic: number, turn: number, bridgeDone: boolean, reduced: boolean) => void
  getCardRect: () => DOMRect | null
}

export const OpenChannel = forwardRef<
  ChannelHandle,
  { reduce: boolean; replay: () => void; webgl: boolean }
>(function OpenChannel({ reduce, replay, webgl }, ref) {
  const root = useRef<HTMLElement>(null)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)

  useImperativeHandle(ref, () => ({
    applyTransition(icRaw, turn, bridgeDone, reduced) {
      const el = root.current!
      const ic = reduced || reduce ? Number(icRaw >= 0.5) : icRaw
      const visible = ic > 0.06
      const eclipseIn = reduced || reduce ? ic : smooth(seg(ic, 0.16, 0.56))
      const settleText = reduced || reduce ? ic : smooth(seg(ic, 0.76, 1))
      // The measured footprint is stationary by the edge-on frame. Project the
      // actual card as the second face so a user flip also survives reversal.
      const projected = !reduced && !reduce && !bridgeDone && turn >= 0.5
      el.style.setProperty('--card-pose', projected ? `perspective(1150px) rotateY(${(turn - 1) * 180}deg)` : 'none')
      el.style.setProperty('--card-light', projected ? `brightness(${1 - 0.24 * Math.sin(Math.PI * turn)})` : 'none')

      el.style.visibility = visible ? 'visible' : 'hidden'
      el.style.backgroundColor = `rgba(2, 3, 4, ${smooth(seg(ic, 0.38, 0.56))})`
      el.style.setProperty('--eclipse-alpha', eclipseIn.toFixed(3))
      el.style.setProperty('--vignette-alpha', (reduced || reduce ? 0 : smooth(seg(ic, 0.14, 0.40)) * (1 - smooth(seg(ic, 0.42, 0.64)))).toFixed(3))
      el.style.setProperty('--contact-text', settleText.toFixed(3))
      el.style.setProperty('--contact-text-y', `${((1 - settleText) * 6).toFixed(2)}px`)
      el.style.setProperty('--card-alpha', projected || bridgeDone ? '1' : '0')
      setMounted(visible)
      setReady(bridgeDone)
    },
    getCardRect() {
      const el = root.current
      if (!el) return null
      const card = el.querySelector<HTMLElement>('.card-footprint')
      if (!card) return null
      const r = card.getBoundingClientRect()
      return r.width > 0 && r.height > 0 ? r : null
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
            <header className="contact-intro">
              <h2>
                {CONTACT_COPY.headlineLine1}
                <br />
                {CONTACT_COPY.headlineLine2}
              </h2>
              <p>{CONTACT_COPY.supporting}</p>
            </header>
            <div className="card-footprint">
              <FlipCard reduce={reduce} />
            </div>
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
