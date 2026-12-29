import { useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { SUBJECT_SCROLL_CONFIG } from '../../config/briefing'
import type { OpeningHandoffState } from './handoff'

/**
 * Single master ScrollTrigger timeline with optional reversible Lenis smooth wheel.
 * - Lenis is strictly desktop-only (never imported in MobilePortfolio) and disabled
 *   for reduced motion or coarse-pointer touch devices.
 * - Driven via GSAP ticker (autoRaf: false) with scrub: true to avoid double smoothing.
 */
export function useMasterTimeline(
  track: RefObject<HTMLDivElement | null>,
  state: OpeningHandoffState,
  ready: boolean,
  reduced: boolean,
  render: (p: number, reduced: boolean) => void,
) {
  useLayoutEffect(() => {
    if (!ready || !track.current) return

    const isCoarseTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false
    const useLenis = !reduced && !isCoarseTouch

    let lenis: Lenis | null = null
    let lenisTick: gsap.TickerCallback | null = null

    if (useLenis) {
      lenis = new Lenis({
        autoRaf: false,
        smoothWheel: true,
        syncTouch: false,
        lerp: 0.12,
        wheelMultiplier: 1.0,
      })
      lenis.on('scroll', ScrollTrigger.update)
      lenisTick = (time) => {
        lenis?.raf(time * 1000)
      }
      gsap.ticker.add(lenisTick)
      gsap.ticker.lagSmoothing(0)
    }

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
      // Single smoothing owner: scrub: true when Lenis interpolates scrollY; numeric fallback otherwise.
      scrub: useLenis || reduced ? true : SUBJECT_SCROLL_CONFIG.scrubSeconds,
      onRefresh: (self) => {
        if (!reduced && !useLenis) self.getTween()?.progress(1)
        master.progress(self.progress)
        draw()
      },
    })
    state.scrollTrigger = trigger

    let jump: gsap.core.Tween | undefined
    let navigating = false
    const cancel = () => {
      // Cancel only the programmatic leg. Ordinary wheel events accumulate in Lenis.
      if (navigating) lenis?.reset()
      navigating = false
      jump?.kill()
      jump = undefined
    }
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'resize']
    inputs.forEach((event) => window.addEventListener(event, cancel, { passive: true, capture: true }))

    state.jump = (y, instant = false) => {
      cancel()
      const target = Math.round(y)
      if (lenis) {
        // Clear pending wheel momentum, including when Replay targets the same position.
        lenis.reset()
        if (instant) {
          lenis.scrollTo(target, { immediate: true, force: true })
          ScrollTrigger.update()
          master.progress(trigger.progress)
          draw()
        } else {
          navigating = true
          lenis.scrollTo(target, {
            onComplete: () => { navigating = false },
            duration: 0.55,
            easing: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
          })
        }
        return
      }

      const move = (pos: number) => {
        window.scrollTo(0, Math.round(pos))
        ScrollTrigger.update()
      }
      if (instant || reduced) {
        move(target)
        if (!reduced) trigger.getTween()?.progress(1)
        master.progress(trigger.progress)
        draw()
        return
      }
      const proxy = { y: window.scrollY }
      jump = gsap.to(proxy, {
        y: target,
        duration: 0.55,
        ease: 'power2.inOut',
        onUpdate: () => move(proxy.y),
        onComplete: () => {
          move(target)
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
      if (lenis) {
        lenis.off('scroll', ScrollTrigger.update)
        if (lenisTick) gsap.ticker.remove(lenisTick)
        lenis.destroy()
        gsap.ticker.lagSmoothing(500, 33)
      }
    }
  }, [track, state, ready, reduced, render])
}
