// Finite pointer and flick selection adapted from React Bits LiquidDrag-TS-CSS
// David Haz, 2603731f. MIT + Commons Clause, public/REACT-BITS-LICENSE.txt
import { BEYOND_SCROLL_CONFIG as cfg } from '../../config/briefing'
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function liquidDrag(
  host: HTMLElement,
  initial: number,
  reduce: boolean,
  change: (i: number) => void,
) {
  const images = Array.from(host.querySelectorAll<HTMLElement>('figure'))
  const at = (n: number) => clamp(n, 0, images.length - 1)
  let position = initial,
    target = initial,
    velocity = 0,
    bend = 0,
    raf = 0,
    last = 0
  let drag: null | { id: number; x: number; origin: number; time: number; speed: number; width: number } =
    null
  const edges = host.querySelectorAll('path')
  const paint = () => {
    images.forEach((el, i) => {
      const d = i - position,
        focus = Math.max(0, 1 - Math.abs(d))
      const scale = 0.86 + 0.22 * focus
      el.style.transform = `translate(-50%,-50%) translateX(${d * 100}%) perspective(1150px) rotateY(${-clamp(d, -1, 1) * 17}deg) skewX(${bend * cfg.maxDragSkewDeg}deg) scale(${scale},${scale + Math.abs(bend) * 0.035})`
      el.style.opacity = String(0.6 + 0.4 * focus)
      el.style.zIndex = String(Math.round(focus * 100))
      el.style.setProperty('--chroma', String(0.8 * focus))
      el.style.setProperty('--wide', -13 * focus + '%')
      const curve = 0.06 + 0.12 * (1 - focus),
        dx = (bend * cfg.maxDragDisplacementPx * 2) / Math.max(1, width)
      edges[i].setAttribute(
        'd',
        `M0 0 Q.5 ${curve} 1 0 Q${0.97 + dx} .5 1 1 Q.5 ${1 - curve} 0 1 Q${0.03 + dx} .5 0 0Z`,
      )
      el.style.setProperty('--offset', bend * cfg.maxDragDisplacementPx + 'px')
    })
  }
  let width = images[0].offsetWidth
  const resize = () => {
    width = images[0].offsetWidth
    paint()
  }
  function frame(now: number) {
    raf = 0
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
    last = now
    if (!drag) {
      velocity += (cfg.stiffness * (target - position) - cfg.damping * velocity) * dt
      position += velocity * dt
    } else velocity *= Math.exp(-dt * 12)
    bend += (clamp(velocity * 0.24, -1, 1) - bend) * (1 - Math.exp(-dt * 27))
    if (Math.abs(target - position) < 0.003 && Math.abs(velocity) < 0.035 && Math.abs(bend) < 0.006) {
      position = target
      velocity = bend = 0
    } else raf = requestAnimationFrame(frame)
    paint()
  }
  function schedule() {
    if (reduce) {
      position = target
      velocity = bend = 0
      paint()
    } else if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }
  function go(i: number) {
    drag = null
    target = at(i)
    change(target)
    schedule()
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    host.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, origin: position, time: e.timeStamp, speed: 0, width }
    velocity = 0
    target = position
  }
  function move(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    const { origin, x, width } = drag
    const next = at(clamp(origin + (x - e.clientX) / width, Math.ceil(origin) - 1, Math.floor(origin) + 1))
    const speed = ((next - target) * 1000) / Math.max(8, e.timeStamp - drag.time)
    drag.speed = 0.4 * drag.speed + 0.6 * speed
    drag.time = e.timeStamp
    velocity = drag.speed
    position = target = next
    schedule()
  }
  function up(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    const { origin, speed, time } = drag
    const delta = target - origin
    const flick = e.timeStamp - time < 100 && Math.abs(speed) > 0.55 && Math.abs(delta) > 0.025
    const advance = e.type === 'pointerup' && (Math.abs(delta) > 0.15 || flick)
    velocity = clamp(velocity, -3, 3)
    go(advance ? (delta > 0 ? Math.floor(origin) + 1 : Math.ceil(origin) - 1) : Math.round(origin))
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
    drag = null
    position = target = at(Math.round(target))
    velocity = bend = 0
    change(target)
    paint()
  }
  const visibility = () => {
    if (document.hidden) stop()
  }
  host.addEventListener('pointerdown', down)
  host.addEventListener('pointermove', move)
  host.addEventListener('pointerup', up)
  host.addEventListener('lostpointercapture', up)
  host.addEventListener('pointercancel', up)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('resize', resize)
  paint()
  return {
    go,
    stop,
    dispose() {
      cancelAnimationFrame(raf)
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerup', up)
      host.removeEventListener('lostpointercapture', up)
      host.removeEventListener('pointercancel', up)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('resize', resize)
    },
  }
}
