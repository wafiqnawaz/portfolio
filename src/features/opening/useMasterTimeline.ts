import { useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SUBJECT_SCROLL_CONFIG } from '../../config/briefing'
import type { OpeningHandoffState } from './handoff'

export function useMasterTimeline(
  track: RefObject<HTMLDivElement | null>,
  state: OpeningHandoffState,
  ready: boolean,
  reduced: boolean,
  render: (p: number, reduced: boolean) => void,
) {
  useLayoutEffect(() => {
    if (!ready || !track.current) return
    const cursor = { p: 0 }
    const draw = () => render(cursor.p, reduced)
    const master = gsap
      .timeline({ paused: true, onUpdate: draw })
      .to(cursor, { p: 1, ease: 'none', duration: 1 })
    const trigger = ScrollTrigger.create({
      trigger: track.current,
      start: 'top top',
      end: 'bottom bottom',
      animation: master,
      scrub: reduced ? true : SUBJECT_SCROLL_CONFIG.scrubSeconds,
      onRefresh: (self) => {
        if (!reduced) self.getTween()?.progress(1)
        master.progress(self.progress)
        draw()
      },
    })
    state.scrollTrigger = trigger
    let jump: gsap.core.Tween | undefined
    const cancel = () => {
      jump?.kill()
      jump = undefined
    }
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'resize']
    inputs.forEach((event) => window.addEventListener(event, cancel, { passive: true, capture: true }))
    state.jump = (y, instant = false) => {
      cancel()
      const move = (pos: number) => {
        window.scrollTo(0, Math.round(pos))
        ScrollTrigger.update()
      }
      if (instant || reduced) {
        move(y)
        if (!reduced) trigger.getTween()?.progress(1)
        master.progress(trigger.progress)
        draw()
        return
      }
      const proxy = { y: window.scrollY }
      jump = gsap.to(proxy, {
        y,
        duration: 0.55,
        ease: 'power2.inOut',
        onUpdate: () => move(proxy.y),
        onComplete: () => {
          move(y)
          jump = undefined
        },
      })
    }
    master.progress(trigger.progress)
    draw()
    return () => {
      cancel()
      inputs.forEach((event) => window.removeEventListener(event, cancel, true))
      trigger.kill()
      master.kill()
      state.scrollTrigger = null
      state.jump = () => {}
    }
  }, [track, state, ready, reduced, render])
}
