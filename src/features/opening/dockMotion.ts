import gsap from 'gsap'
import { clamp01, easeOut, seg } from './motion'
import { dockContour, type Surface } from './dockContour'

export type DockEntrance = 'form' | 'restore' | 'immediate'

export function attachDock(root: HTMLElement, reduced: boolean, entrance: DockEntrance) {
  const handle = root.querySelector('button')!
  const path = root.querySelector('path')!
  const nav = root.querySelector('nav')!
  const rows = Array.from(nav.querySelectorAll('button'))
  const icons = Array.from(nav.querySelectorAll('svg'))
  const indicator = nav.querySelector('i')!
  const duration = reduced || entrance === 'immediate' ? 0 : entrance === 'restore' ? 200 : 750
  const surface: Surface = {
    progress: 0, formationMs: 750, press: 0, height: 360, hoverY: 0, bulge: 0,
  }
  let elapsed = 0, pitch = 0, lastTick = 0
  let swelling = 0, targetRowY = 0, pressed = 0
  let open = false, ticking = false
  let press: { x: number; y: number } | null = null
  let suppressClick = false

  function select(index: number) {
    indicator.style.transform = `translateY(${index * 100}%)`
  }

  const rowCenter = (index: number) => 29 + (index + .5) * pitch - nav.scrollTop

  function alignTips() {
    if (!nav.hasAttribute('data-lenis-prevent')) return
    const center = root.getBoundingClientRect().top + 25
    rows.forEach((row, i) => {
      row.style.setProperty('--tip-y', center + rowCenter(i) + 'px')
    })
  }

  function draw() {
    const p = surface.progress
    const forming = elapsed < duration
    surface.formationMs = forming && entrance === 'form' ? elapsed : 750
    root.style.opacity = forming ? String(easeOut(seg(elapsed, 0, entrance === 'restore' ? 200 : 180))) : '1'
    handle.style.opacity = String(easeOut(seg(surface.formationMs, 500, 750)))
    path.setAttribute('d', dockContour(surface))
    root.style.setProperty('--reflection', String(1 - .7 * seg(p, .13, .59)))
    nav.style.opacity = String(seg(p, .64, .76))
    icons.forEach((icon, i) => {
      const t = easeOut(seg(p, .62 + i * .05, .75 + i * .05))
      icon.style.opacity = String(t)
      icon.style.translate = `0 ${(t - 1) * 14}px`
    })
    root.toggleAttribute('data-ready', p === 1)
    root.toggleAttribute('data-rest', !forming && p === 0)
    nav.style.pointerEvents = p > .88 ? 'auto' : 'none'
  }

  function stop() {
    gsap.ticker.remove(tick)
    ticking = false
  }
  function wake() {
    if (reduced) draw()
    else if (!document.hidden && !ticking) {
      lastTick = performance.now()
      ticking = true
      gsap.ticker.add(tick)
    }
  }
  function tick() {
    // A slow scene frame must not extend the formation or the menu travel.
    const now = performance.now()
    const dt = now - lastTick
    lastTick = now
    const approach = (value: number, target: number, ms: number) =>
      Math.abs(target - value) < .01 ? target : target + (value - target) * Math.exp(-dt * 6 / ms)
    elapsed = Math.min(duration, elapsed + dt)
    surface.progress = clamp01(surface.progress + dt / (open ? 530 : -380))
    surface.press = approach(surface.press, pressed, pressed ? 150 : 300)
    surface.hoverY = approach(surface.hoverY, targetRowY, 180)
    surface.bulge = approach(surface.bulge, swelling, swelling ? 180 : 300)
    draw()
    if (elapsed === duration && surface.progress === Number(open) && surface.press === pressed &&
        surface.bulge === swelling && surface.hoverY === targetRowY) stop()
  }

  function resize() {
    surface.height = Math.min(360, innerHeight - root.getBoundingClientRect().top - 16)
    const available = surface.height - 66
    pitch = Math.max(44, available / rows.length)
    nav.style.height = available + 'px'
    nav.toggleAttribute('data-lenis-prevent', available < 44 * rows.length)
    alignTips()
    draw()
  }

  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  window.addEventListener('resize', resize, options)
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : wake(), options)
  handle.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    press = { x: e.clientX, y: e.clientY }
    suppressClick = false
    if (!reduced) pressed = 1.6
    wake()
  }, options)
  window.addEventListener('pointermove', e => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) >= 6) suppressClick = true
  }, options)
  function release() {
    if (!press) return
    press = null
    pressed = 0
    wake()
  }
  window.addEventListener('pointerup', release, options)
  window.addEventListener('pointercancel', release, options)
  window.addEventListener('blur', release, options)
  nav.addEventListener('scroll', alignTips, options)
  nav.addEventListener('focusin', () => nav.setAttribute('data-keyboard', ''), options)
  nav.addEventListener('focusout', () => nav.removeAttribute('data-keyboard'), options)
  nav.addEventListener('pointermove', () => nav.removeAttribute('data-keyboard'), options)
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', () => {
      if (!open || reduced) return
      targetRowY = rowCenter(i)
      if (surface.bulge < .1) surface.hoverY = targetRowY
      swelling = 2.6
      wake()
    }, options)
    row.addEventListener('pointerleave', () => {
      swelling = 0
      wake()
    }, options)
  })
  resize()
  wake()

  return {
    select,
    dragged: () => suppressClick,
    expand(next: boolean) {
      open = next
      if (open) elapsed = duration
      swelling = 0
      if (reduced) surface.progress = Number(open)
      wake()
    },
    dispose() {
      listeners.abort()
      stop()
    },
  }
}
