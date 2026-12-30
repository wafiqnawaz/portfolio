import gsap from 'gsap'
import { clamp01, easeOut, seg } from './motion'
import { dockContour, type Surface } from './dockContour'

const storageKey = 'wafiq:dock'
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function attachDock(root: HTMLElement, reduced: boolean) {
  const handle = root.querySelector('button')!
  const path = root.querySelector('path')!
  const nav = root.querySelector('nav')!
  const rows = Array.from(nav.querySelectorAll('button'))
  const icons = Array.from(nav.querySelectorAll('svg'))
  const indicator = nav.querySelector('i')!
  const surface: Surface = {
    progress: 0, time: 0, pullX: 0, pullY: 0, trail: 0,
    height: 378, pitch: 50, offset: 0, hoverY: 0, bulge: 0,
  }
  let position = .5
  try {
    const saved = Number.parseFloat(sessionStorage.getItem(storageKey) ?? '')
    if (Number.isFinite(saved)) position = clamp01(saved)
  } catch { /* Session storage is optional. */ }

  let anchor = 0, centerX = 0, margin = 0, range = 0, rail = 0
  let targetX = 0, targetY = 0, swelling = 0, targetRowY = 0
  let open = false, ticking = false, suppressClick = false
  let press: { id: number; x: number; y: number; start: number; time: number } | undefined

  let active = 0, gap = 3, compact = false
  const slot = (index: number) => index + Number(!compact && index >= gap)
  const rowCenter = (index: number) =>
    surface.offset + (compact ? 56 - surface.height / 2 + 22 : -3 * surface.pitch) + slot(index) * surface.pitch

  // Compact labels sit outside the scrolling list, in viewport coordinates.
  function alignTips() {
    if (!compact) return
    rows.forEach((row, i) => {
      row.style.setProperty('--tip-y', anchor + rowCenter(i) - nav.scrollTop + 'px')
    })
  }

  function select(index: number) {
    active = index
    indicator.style.transform = `translateY(${slot(active) * 100}%)`
  }

  function place() {
    anchor = margin + position * range
    root.style.top = anchor + 'px'
    // Reserve a whole slot for the original handle. At the limits more
    // chapters fan out on the side with room, in the same reading order.
    const half = surface.height / 2
    const inset = Math.min(margin - 38, (innerHeight - surface.height - surface.pitch) / 2)
    const shift = Math.ceil(Math.max(0, half + inset - Math.min(anchor, innerHeight - anchor)) / surface.pitch)
    gap = 3 + Math.sign(anchor - innerHeight / 2) * Math.min(3, shift)
    const offset = (3 - gap) * surface.pitch
    const upper = rail + half - anchor
    surface.offset = compact ? upper : clamp(offset, upper, innerHeight - half - 8 - anchor)
    const top = 30 + surface.offset - half
    nav.style.top = top + (compact ? 56 : 12) + 'px'
    nav.style.height = surface.height - (compact ? 68 : 24) + 'px'
    const handleY = compact ? top - 4 : surface.offset - offset
    handle.style.setProperty('--handle-y', handleY + 'px')
    rows.forEach((row, i) => { row.style.gridRow = String(slot(i) + 1) })
    select(active)
    alignTips()
  }

  let previousProgress = -1
  function draw() {
    path.setAttribute('d', dockContour(surface))
    const p = surface.progress
    if (previousProgress === p) return
    previousProgress = p
    root.style.setProperty('--reflection', String(1 - .7 * seg(p, .13, .59)))
    // Wait for the crown to clear the end rows at either travel limit.
    nav.style.opacity = String(seg(p, .64, .76))
    icons.forEach((icon, i) => {
      const t = easeOut(seg(p, .62 + i * .05, .75 + i * .05))
      icon.style.opacity = String(t)
      const y = rowCenter(i)
      icon.style.translate = `0 ${(t - 1) * y * .16}px`
    })
    root.toggleAttribute('data-ready', p === 1)
    root.toggleAttribute('data-rest', p === 0)
    nav.style.pointerEvents = p > .88 ? 'auto' : 'none'
  }

  function stop() {
    gsap.ticker.remove(tick)
    ticking = false
  }
  function wake() {
    if (reduced) draw()
    else if (!document.hidden && !ticking) {
      ticking = true
      gsap.ticker.add(tick)
    }
  }
  function tick(_: number, delta: number) {
    const dt = Math.min(64, delta)
    const approach = (value: number, target: number, ms: number) =>
      Math.abs(target - value) < .001 ? target : target + (value - target) * Math.exp(-dt * 3 / ms)
    surface.progress = clamp01(surface.progress + dt / (open ? 550 : -400))
    surface.time += dt * Math.PI * 2 / 7000
    surface.pullX = approach(surface.pullX, targetX, 180)
    surface.pullY = approach(surface.pullY, targetY, 180)
    surface.trail = approach(surface.trail, 0, press ? 200 : 350)
    surface.hoverY = approach(surface.hoverY, targetRowY, 120)
    surface.bulge = approach(surface.bulge, swelling, 180)
    draw()
    if (surface.progress === 1 && surface.bulge === swelling && surface.hoverY === targetRowY) stop()
  }
  function resize() {
    // Protect the existing top and bottom rails, including Replay.
    margin = Math.min(innerHeight / 2, innerHeight * .04 + 88)
    range = innerHeight - margin * 2
    // When the stage is taller than the window, retain the Replay rail
    // and let the existing compact list scroll below the close handle.
    rail = clamp(innerHeight * .04 + 52, 8, Math.max(8, innerHeight - 172))
    surface.height = Math.min(innerHeight - rail - 8, 378)
    compact = surface.height < 332
    surface.pitch = compact ? 44 : (surface.height - 24) / 7
    nav.toggleAttribute('data-lenis-prevent', compact)
    place()
    centerX = root.getBoundingClientRect().left + 30
    draw()
  }
  function resetPull() {
    targetX = targetY = 0
  }
  function blockWheel(e: WheelEvent) {
    if (!e.ctrlKey) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || open) return
    suppressClick = false
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, start: anchor, time: e.timeStamp }
    handle.setPointerCapture(e.pointerId)
    resetPull()
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary || open) return
    if (press && press.id === e.pointerId) {
      const dy = e.clientY - press.y
      if (!suppressClick && Math.hypot(e.clientX - press.x, dy) < 6) return
      if (!suppressClick) {
        root.dataset.dragging = ''
        window.addEventListener('wheel', blockWheel, { passive: false, capture: true })
      }
      suppressClick = true
      const previous = anchor
      position = clamp01((press.start + dy - margin) / Math.max(1, range))
      place()
      const speed = (anchor - previous) / Math.max(8, e.timeStamp - press.time)
      press.time = e.timeStamp
      if (!reduced) {
        surface.pullX = surface.pullY = 0
        surface.trail = -15 * Math.tanh(speed * .85)
        draw()
      }
      return
    }
    if (reduced || e.pointerType === 'touch' || e.buttons) return
    const x = e.clientX - centerX, y = e.clientY - anchor
    const distance = Math.hypot(x, y)
    const strength = (1 - seg(distance, 28, 100)) / Math.max(28, distance)
    targetX = x * strength
    targetY = y * strength
  }
  function release(e?: PointerEvent) {
    if (!press || (e && press.id !== e.pointerId)) return
    if (handle.hasPointerCapture(press.id)) handle.releasePointerCapture(press.id)
    press = undefined
    window.removeEventListener('wheel', blockWheel, true)
    delete root.dataset.dragging
    if (suppressClick) {
      try { sessionStorage.setItem(storageKey, String(position)) } catch { /* private browsing */ }
    }
  }
  function visibility() {
    if (document.hidden) {
      release()
      resetPull()
      stop()
    } else wake()
  }

  resize()
  wake()
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  window.addEventListener('resize', resize, options)
  window.addEventListener('pointermove', move, options)
  window.addEventListener('blur', () => { release(); resetPull() }, options)
  document.addEventListener('pointerleave', resetPull, options)
  document.addEventListener('visibilitychange', visibility, options)
  handle.addEventListener('pointerdown', down, options)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    handle.addEventListener(name, release, options)
  nav.addEventListener('scroll', alignTips, options)
  // Tab takes precedence over a pointer parked on a different icon.
  nav.addEventListener('focusin', () => nav.setAttribute('data-keyboard', ''), options)
  nav.addEventListener('focusout', () => nav.removeAttribute('data-keyboard'), options)
  nav.addEventListener('pointermove', () => nav.removeAttribute('data-keyboard'), options)
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', () => {
      if (!open || reduced) return
      targetRowY = rowCenter(i) - nav.scrollTop
      if (surface.bulge < .1) surface.hoverY = targetRowY
      swelling = 4
      wake()
    }, options)
    row.addEventListener('pointerleave', () => {
      swelling = 0
      wake()
    }, options)
  })

  return {
    select,
    dragged: () => suppressClick,
    expand(next: boolean) {
      open = next
      resetPull()
      swelling = 0
      if (reduced) surface.progress = Number(open)
      wake()
    },
    dispose() {
      listeners.abort()
      release()
      stop()
    },
  }
}
