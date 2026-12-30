// Adapted from React Bits FlipCard-TS-CSS 44186807 by David Haz.
// MIT + Commons Clause (public/REACT-BITS-LICENSE.txt). Native button and GSAP replace Motion.
import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { CONTACT_COPY, CONTACTS, SITE_IDENTITY } from '../../config/content'

export function FlipCard({ reduce }: { reduce: boolean }) {
  const [shown, setShown] = useState(false)
  const rotor = useRef<HTMLSpanElement>(null)
  const tilt = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const el = rotor.current!
    const tween = gsap.to(el, {
      rotationY: shown ? 180 : 0,
      duration: reduce ? 0 : 0.63,
      ease: 'power3.inOut',
    })
    return () => {
      tween.kill()
    }
  }, [shown, reduce])
  useLayoutEffect(() => {
    const el = tilt.current!
    if (reduce) {
      gsap.set(el, { clearProps: 'transform' })
      return
    }
    const x = gsap.quickTo(el, 'rotationX', { duration: 0.34, ease: 'power3.out' })
    const y = gsap.quickTo(el, 'rotationY', { duration: 0.34, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const rect = el.parentElement!.getBoundingClientRect()
      const px = gsap.utils.clamp(0, 1, (e.clientX - rect.left) / rect.width)
      const py = gsap.utils.clamp(0, 1, (e.clientY - rect.top) / rect.height)
      x((0.5 - py) * 16)
      y((px - 0.5) * 16)
    }
    const reset = () => {
      x(0)
      y(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', reset)
    return () => {
      x.tween.kill()
      y.tween.kill()
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', reset)
    }
  }, [reduce])
  return (
    <div className="card-mount">
      <button
        className="flip-card"
        ref={tilt}
        onClick={() => setShown(!shown)}
        aria-pressed={shown}
        aria-label="Flip Wafiq’s contact card"
      >
        <span className="flip-card__rotor" ref={rotor}>
          <span className="flip-card__face" aria-hidden={shown} inert={shown}>
            <svg viewBox="0 0 200 200" aria-hidden="true">
              {Array.from({ length: 22 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="100"
                  cy="100"
                  rx="90"
                  ry="40"
                  stroke="currentColor"
                  strokeWidth=".85"
                  fill="none"
                  transform={`rotate(${i * 8.18} 100 100)`}
                />
              ))}
            </svg>
            <strong>{SITE_IDENTITY.name}</strong>
            <span>
              {CONTACT_COPY.cardFrontLine1}
              <br />
              {CONTACT_COPY.cardFrontLine2}
            </span>
            <small>FLIP ↻</small>
          </span>
          <span className="flip-card__face back" aria-hidden={!shown} inert={!shown}>
            {CONTACTS.map((c) => (
              <span key={c.id}>
                <small>{c.label}</small>
                {c.value}
              </span>
            ))}
            <span className="card-signature">
              <strong>{CONTACT_COPY.cardBackStatus}</strong>
              <small>{CONTACT_COPY.cardBackNote}</small>
            </span>
          </span>
        </span>
      </button>
    </div>
  )
}
