/**
 * Infinite 2D toroidal photo wall layout & physics engine.
 * Pure TypeScript + DOM transforms (zero WebGL contexts, zero external physics deps).
 *
 * Each period includes the ten prints once. The pooled neighbours cover
 * both wrap seams. Input and velocity sleep offstage and during a flight.
 */

import { BEYOND_SCROLL_CONFIG as CFG } from '../../config/briefing'
import type { InterestImage } from '../../config/interests'

export interface SlotSpec {
  slotIndex: number
  imageIndex: number
  image: InterestImage
  col: number
  row: number
  baseX: number
  baseY: number
  width: number
  height: number
  colPeriodH: number
  isPrimary: boolean
}

export interface TileTransform {
  x: number
  y: number
  tz: number
  rotX: number
  rotY: number
  scale: number
  visible: boolean
}

export interface SlotSnapshot {
  slotIndex: number
  imageIndex: number
  left: number
  top: number
  width: number
  height: number
  rotX: number
  rotY: number
  tz: number
  scale: number
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const mod = (n: number, m: number) => ((n % m) + m) % m

export interface GalleryLayout {
  tileW: number
  gap: number
  pitchX: number
  basePeriodW: number
  periodW: number
  copiesX: number
  avgColH: number
  maxTileH: number
  slots: SlotSpec[]
}

/** Build a balanced repeating layout directly from the manifest's natural dimensions. */
export function buildGalleryLayout(
  images: readonly InterestImage[],
  vw: number,
  vh: number,
): GalleryLayout {
  const gap = CFG.gapPx
  const tileW = Math.round(vw * CFG.tileWidthAt1440 / 1440)
  const pitchX = Math.max(tileW + gap, Math.round(vw * .34))
  // Two pairs of upright prints alternate with wider, staggered groups.
  // Keep each photograph in one lane so independent Y wraps cannot bring
  // a duplicate into an adjacent lane.
  const columns = images.length === 10
    ? [[1, 7, 3], [4, 0], [9, 5, 2], [8, 6]]
    : Array.from({ length: 4 }, (_, c) => images.flatMap((_, i) => i % 4 === c ? [i] : []))
  const scales = [.90, .84, .81, 1, 1, .92, .98, .99, .90, 1.03]
  const basePeriodW = columns.length * pitchX
  const copiesX = 2
  const periodW = basePeriodW * copiesX
  const slots: SlotSpec[] = []
  let colHSum = 0
  let maxTileH = 0

  for (let copy = 0; copy < copiesX; copy++) {
    columns.forEach((seq, c) => {
      if (!seq.length) return
      const widths = seq.map(i => Math.round(tileW * (scales[i] ?? 1)))
      const heights = seq.map((i, r) => Math.round(widths[r] * images[i].height / images[i].width))
      const tallest = Math.max(...heights)
      maxTileH = Math.max(maxTileH, tallest)
      const total = heights.reduce((sum, h) => sum + h, 0)
      // Extra air belongs mostly at the seam, away from the reading group.
      const period = Math.max(total + gap * seq.length, vh + tallest + 48)
      const surplus = period - total - gap * seq.length
      const extra = surplus / seq.length
      const spacing = gap + (seq.length === 2 ? extra : Math.min(vh * .035, extra))
      const first = c === 1 ? (vh - heights[0]) / 2
        : c === 3 ? -heights[0] * .35
        : (vh - heights[0] - heights[1] - spacing) / 2 + (c === 0 ? -.045 : .048) * vh
      if (!copy) colHSum += period
      const col = copy * columns.length + c
      for (let cycle = 0; cycle < 2; cycle++) {
        let y = first + cycle * period
        seq.forEach((imageIndex, r) => {
          const width = widths[r], height = heights[r]
          // Place the third print across the seam, clear of the opening view.
          if (r === 2) y = clamp((vh + period - height) / 2 + cycle * period, y + gap - spacing,
            first + (cycle + 1) * period - height - gap)
          const offset = (c === 0 ? 1 : c === 2 ? -1 : 0) * (pitchX - width - gap) * .31
          slots.push({
            slotIndex: slots.length, imageIndex, image: images[imageIndex], col,
            row: cycle * seq.length + r,
            baseX: (col + .5) * pitchX - width / 2 + offset,
            baseY: y, width, height, colPeriodH: 2 * period,
            isPrimary: copy === 0 && cycle === 0,
          })
          y += height + spacing
        })
      }
    })
  }

  return {
    tileW,
    gap,
    pitchX,
    basePeriodW,
    periodW,
    copiesX,
    avgColH: 2 * colHSum / columns.length,
    maxTileH,
    slots,
  }
}

export interface GalleryController {
  setLayout: (layout: GalleryLayout, nodes: (HTMLElement | null)[]) => void
  setActive: (active: boolean) => void
  setReducedMotion: (reduced: boolean) => void
  freeze: () => void
  unfreeze: () => void
  getCamera: () => { x: number; y: number }
  setCamera: (x: number, y: number) => void
  centerSlot: (slotIndex: number, immediate?: boolean) => void
  getSnapshot: (slotIndex: number) => SlotSnapshot | null
  getFlatRect: (slotIndex: number) => { left: number; top: number; width: number; height: number } | null
  panBy: (dx: number, dy: number) => void
  reset: () => void
  dispose: () => void
}

export interface GalleryCallbacks {
  onSelect: (snapshot: SlotSnapshot) => void
}

export function createInfiniteGallery(
  host: HTMLElement,
  callbacks: GalleryCallbacks,
): GalleryController {
  let layout: GalleryLayout | null = null
  let nodes: (HTMLElement | null)[] = []
  let active = false
  let reduced = false
  let frozen = false
  let camX = 0, camY = 0
  let initializedCamera = false
  let vx = 0, vy = 0, targetX = 0, targetY = 0
  let panTargetX: number | null = null
  let panTargetY: number | null = null

  // Per-tile hover scale (smooth, zero layout shift)
  let hoveredSlot = -1
  const tileScales: number[] = []
  const lastTransforms: TileTransform[] = []

  let raf = 0
  let lastFrame = 0
  let vw = host.clientWidth || window.innerWidth
  let vh = host.clientHeight || window.innerHeight

  function computeCenteredCamera(l: GalleryLayout) {
    return { x: l.pitchX * 1.5 - vw / 2, y: 0 }
  }

  function wrapCoord(world: number, cam: number, period: number, size: number) {
    // Center wrap window symmetrically around viewport so offscreen exit matches entry.
    const pad = size + 64
    return mod(world - cam + pad, period) - pad
  }

  function computeTile(slot: SlotSpec): TileTransform {
    const x = wrapCoord(slot.baseX, camX, layout!.periodW, slot.width)
    const y = wrapCoord(slot.baseY, camY, slot.colPeriodH, slot.height)
    const margin = 120
    const visible =
      x + slot.width > -margin && x < vw + margin && y + slot.height > -margin && y < vh + margin

    if (reduced) {
      return { x, y, tz: 0, rotX: 0, rotY: 0, scale: 1, visible }
    }

    const cx = x + slot.width * 0.5
    const cy = y + slot.height * 0.5
    const nx = clamp((cx - vw * 0.5) / Math.max(1, vw * 0.56), -1.35, 1.35)
    const ny = clamp((cy - vh * 0.5) / Math.max(1, vh * 0.56), -1.35, 1.35)
    const r2 = nx * nx + ny * ny

    const bend = CFG.edgeBend
    const rotY = -nx * bend * 9.5
    const rotX = ny * bend * 7
    const tz = -r2 * (bend * 34)
    const scale = tileScales[slot.slotIndex] ?? 1

    return {
      x, y,
      tz,
      rotX,
      rotY,
      scale,
      visible,
    }
  }

  function paint() {
    if (!layout) return
    for (let i = 0; i < layout.slots.length; i++) {
      const slot = layout.slots[i]
      const el = nodes[i]
      if (!el) continue
      const tf = computeTile(slot)
      lastTransforms[i] = tf
      // Offscreen primaries remain in the keyboard sequence. The wall
      // clips their paint without becoming a native scroll container.
      if (!tf.visible && !slot.isPrimary) {
        el.style.visibility = 'hidden'
        continue
      }
      el.style.visibility = ''
      const zOrder = i === hoveredSlot ? '12' : '1'
      if (el.style.zIndex !== zOrder) el.style.zIndex = zOrder
      el.style.transform = reduced
        ? `translate3d(${tf.x.toFixed(2)}px, ${tf.y.toFixed(2)}px, 0)`
        : `translate3d(${tf.x.toFixed(2)}px, ${tf.y.toFixed(2)}px, ${tf.tz.toFixed(1)}px) rotateX(${tf.rotX.toFixed(2)}deg) rotateY(${tf.rotY.toFixed(2)}deg) scale3d(${tf.scale.toFixed(4)}, ${tf.scale.toFixed(4)}, 1)`
    }
  }

  function step(now: number) {
    raf = 0
    if (!active || frozen || !layout || document.hidden) return
    const dt = Math.min(0.032, Math.max(0.001, (now - lastFrame) / 1000))
    lastFrame = now

    let moving = false

    if (panTargetX !== null && panTargetY !== null) {
      const k = 1 - Math.exp(-dt * 9)
      const dx = panTargetX - camX
      const dy = panTargetY - camY
      if (Math.hypot(dx, dy) < 0.5) {
        camX = panTargetX
        camY = panTargetY
        panTargetX = panTargetY = null
      } else {
        camX += dx * k
        camY += dy * k
        moving = true
      }
    } else if (!reduced) {
      const braking = Math.hypot(targetX, targetY) < Math.hypot(vx, vy)
      const k = 1 - Math.exp(-3000 * dt / (braking ? CFG.decelerateMs : CFG.accelerateMs))
      vx += (targetX - vx) * k
      vy += (targetY - vy) * k
      if (!targetX && Math.abs(vx) < 1) vx = 0
      if (!targetY && Math.abs(vy) < 1) vy = 0
      camX += vx * dt
      camY += vy * dt
      moving = Boolean(vx || vy)
    }

    if (!reduced) {
      const sk = 1 - Math.exp(-dt * 14)
      for (let i = 0; i < layout.slots.length; i++) {
        const goal = i === hoveredSlot ? CFG.hoverScale : 1
        const cur = tileScales[i] ?? 1
        if (Math.abs(goal - cur) > 0.0005) {
          tileScales[i] = cur + (goal - cur) * sk
          moving = true
        } else {
          tileScales[i] = goal
        }
      }
    }

    paint()
    if (moving) {
      raf = requestAnimationFrame(step)
    }
  }

  function wake() {
    if (!active || frozen || document.hidden) return
    if (reduced && panTargetX === null) {
      paint()
      return
    }
    if (!raf) {
      lastFrame = performance.now()
      raf = requestAnimationFrame(step)
    }
  }

  function stopRaf() {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  function stopCamera() {
    vx = vy = targetX = targetY = 0
    panTargetX = panTargetY = null
    stopRaf()
  }

  function onPointerMove(e: PointerEvent) {
    if (!active || frozen || reduced || e.buttons || e.pointerType === 'touch') return
    // The HUD rails have pointer-events:none. Reserve their actual bounds
    // even when the browser hit-tests the underlying wall.
    const over = (element: Element | null | undefined) => {
      const r = element?.getBoundingClientRect()
      return r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    }
    if (over(host.closest('.opening-stage')?.querySelector('.top-rail')) ||
        over(host.parentElement?.querySelector('.sq-edge-bottom')) ||
        document.querySelector('.liquid-dock[data-open="true"]')) {
      stopCamera()
      return
    }
    const axis = (n: number) => {
      const t = clamp((Math.abs(n) - CFG.deadZone) / (1 - CFG.deadZone), 0, 1)
      return Math.sign(n) * t * t * (3 - 2 * t)
    }
    const x = axis(2 * e.clientX / vw - 1)
    const y = axis(2 * e.clientY / vh - 1)
    const speed = CFG.speed / Math.max(1, Math.hypot(x, y))
    panTargetX = panTargetY = null
    targetX = x * speed
    targetY = y * speed
    wake()
  }

  function onPointerLeave() {
    stopCamera()
    hoveredSlot = -1
    wake()
  }

  function onClickCapture(e: MouseEvent) {
    if (!active || frozen || !layout) return
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-slot-index]')
    if (!target) return
    const slotIndex = Number(target.dataset.slotIndex)
    if (!Number.isInteger(slotIndex) || !layout.slots[slotIndex]) return
    // An immediate Enter can arrive while Tab is still centring a print.
    if (!e.detail && panTargetX !== null) centerSlot(slotIndex, true)
    const snap = getSnapshot(slotIndex)
    if (snap) callbacks.onSelect(snap)
  }

  function onPointerOver(e: PointerEvent) {
    if (!active || frozen || reduced || e.pointerType === 'touch') return
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-slot-index]')
    const next = target ? Number(target.dataset.slotIndex) : -1
    if (next !== hoveredSlot) {
      hoveredSlot = Number.isInteger(next) ? next : -1
      wake()
    }
  }

  function onVisibility() {
    if (document.hidden) stopCamera()
    else if (active && !frozen) paint()
  }

  function getFlatRect(slotIndex: number) {
    if (!layout || !layout.slots[slotIndex]) return null
    const slot = layout.slots[slotIndex]
    const hostRect = host.getBoundingClientRect()
    const x = wrapCoord(slot.baseX, camX, layout.periodW, slot.width)
    const y = wrapCoord(slot.baseY, camY, slot.colPeriodH, slot.height)
    return {
      left: hostRect.left + x,
      top: hostRect.top + y,
      width: slot.width,
      height: slot.height,
    }
  }

  function getSnapshot(slotIndex: number): SlotSnapshot | null {
    if (!layout || !layout.slots[slotIndex]) return null
    const slot = layout.slots[slotIndex]
    const tf = lastTransforms[slotIndex] ?? computeTile(slot)
    const flat = getFlatRect(slotIndex)
    if (!flat) return null
    return {
      slotIndex,
      imageIndex: slot.imageIndex,
      ...flat,
      rotX: tf.rotX,
      rotY: tf.rotY,
      tz: tf.tz,
      scale: tf.scale,
    }
  }

  function centerSlot(slotIndex: number, immediate = false) {
    if (!layout || !layout.slots[slotIndex]) return
    const slot = layout.slots[slotIndex]
    // Shift camera by the shortest wrapped delta so the chosen slot glides into the center.
    const x = wrapCoord(slot.baseX, camX, layout.periodW, slot.width)
    const y = wrapCoord(slot.baseY, camY, slot.colPeriodH, slot.height)
    stopCamera()
    const shortest = (d: number, period: number) => d - Math.round(d / period) * period
    const dx = shortest(x + (slot.width - vw) / 2, layout.periodW)
    const dy = shortest(y + (slot.height - vh) / 2, slot.colPeriodH)
    if (Math.abs(dx) < vw * 0.34 && Math.abs(dy) < vh * 0.34) return
    vx = vy = 0
    if (immediate || reduced) {
      camX += dx
      camY += dy
      panTargetX = panTargetY = null
      paint()
    } else {
      panTargetX = camX + dx
      panTargetY = camY + dy
      wake()
    }
  }

  const ac = new AbortController()
  const opts = { signal: ac.signal }
  host.addEventListener('pointerdown', stopCamera, opts)
  host.addEventListener('pointermove', onPointerMove, opts)
  host.addEventListener('pointerleave', onPointerLeave, opts)
  host.addEventListener('pointerover', onPointerOver, opts)
  host.addEventListener('click', onClickCapture, { signal: ac.signal, capture: true })
  document.addEventListener('visibilitychange', onVisibility, opts)
  window.addEventListener('blur', stopCamera, opts)
  document.addEventListener('focusin', stopCamera, { ...opts, capture: true })

  return {
    setLayout(nextLayout, nextNodes) {
      const prev = layout
      const prevVw = vw
      const prevVh = vh
      vw = host.clientWidth || window.innerWidth
      vh = host.clientHeight || window.innerHeight
      layout = nextLayout
      nodes = nextNodes
      tileScales.length = nextLayout.slots.length
      for (let i = 0; i < tileScales.length; i++) {
        tileScales[i] = tileScales[i] || 1
      }
      if (!initializedCamera) {
        const c = computeCenteredCamera(nextLayout)
        camX = c.x
        camY = c.y
        initializedCamera = true
      } else if (prev && (prevVw !== vw || prevVh !== vh)) {
        // Keep normalized visual anchor stable across resizes.
        const rx = camX / Math.max(1, prev.basePeriodW)
        const ry = camY / Math.max(1, prev.avgColH)
        camX = rx * nextLayout.basePeriodW
        camY = ry * nextLayout.avgColH
      }
      paint()
    },
    setActive(next) {
      if (active === next) return
      active = next
      if (!active) {
        stopCamera()
        hoveredSlot = -1
        tileScales.fill(1)
      } else {
        vw = host.clientWidth || window.innerWidth
        vh = host.clientHeight || window.innerHeight
        paint()
      }
    },
    setReducedMotion(next) {
      reduced = next
      if (reduced) {
        stopCamera()
        hoveredSlot = -1
        for (let i = 0; i < tileScales.length; i++) tileScales[i] = 1
      }
      paint()
    },
    freeze() {
      frozen = true
      stopCamera()
    },
    unfreeze() {
      frozen = false
      paint()
    },
    getCamera: () => ({ x: camX, y: camY }),
    setCamera(x, y) {
      camX = x
      camY = y
      vx = vy = 0
      paint()
    },
    centerSlot,
    getSnapshot,
    getFlatRect,
    panBy(dx, dy) {
      if (frozen || !active) return
      stopCamera()
      camX += dx
      camY += dy
      paint()
    },
    reset() {
      if (!layout) return
      stopCamera()
      hoveredSlot = -1
      const c = computeCenteredCamera(layout)
      camX = c.x
      camY = c.y
      for (let i = 0; i < tileScales.length; i++) tileScales[i] = 1
      paint()
    },
    dispose() {
      ac.abort()
      stopRaf()
    },
  }
}
