/**
 * Infinite 2D toroidal photo wall layout & physics engine.
 * Pure TypeScript + DOM transforms (zero WebGL contexts, zero external physics deps).
 *
 * Each period includes the ten prints once plus deliberate world-space
 * typographic bands that move and wrap identically with the photographs.
 * Input and velocity sleep offstage and during a flight.
 */

import { BEYOND_SCROLL_CONFIG as CFG } from '../../config/briefing'
import type { InterestImage } from '../../config/interests'

export interface SlotSpec {
  slotIndex: number
  kind: 'image'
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

export interface TextBandSpec {
  bandIndex: number
  kind: 'hero' | 'note'
  col: number
  row: number
  baseX: number
  baseY: number
  width: number
  height: number
  colPeriodH: number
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
  bands: TextBandSpec[]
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
  // 4 lanes: photographs extend past all viewport edges with deliberate
  // typographic bands seated directly inside the middle lane's negative space
  // and echoed quietly in the off-center flanking lane across the wrap.
  type Entry = { kind: 'image'; imageIndex: number } | { kind: 'text'; variant: 'hero' | 'note' }
  const columns: Entry[][] = images.length === 10
    ? [
        [{ kind: 'image', imageIndex: 1 }, { kind: 'image', imageIndex: 7 }, { kind: 'image', imageIndex: 3 }],
        [{ kind: 'image', imageIndex: 4 }, { kind: 'text', variant: 'hero' }, { kind: 'image', imageIndex: 0 }],
        [{ kind: 'image', imageIndex: 9 }, { kind: 'image', imageIndex: 5 }, { kind: 'image', imageIndex: 2 }],
        [{ kind: 'image', imageIndex: 8 }, { kind: 'text', variant: 'note' }, { kind: 'image', imageIndex: 6 }],
      ]
    : Array.from({ length: 4 }, (_, c) => {
        const items: Entry[] = images.flatMap((_, i) => i % 4 === c ? [{ kind: 'image' as const, imageIndex: i }] : [])
        if (c === 1) items.splice(1, 0, { kind: 'text', variant: 'hero' })
        return items
      })

  const scales = [.90, .86, .84, 1, .92, .94, .98, 1, .92, 1.02]
  const heroBandH = clamp(Math.round(vh * 0.25), 186, 260)
  const noteBandH = clamp(Math.round(vh * 0.14), 104, 150)

  const basePeriodW = columns.length * pitchX
  const copiesX = 2
  const periodW = basePeriodW * copiesX
  const slots: SlotSpec[] = []
  const bands: TextBandSpec[] = []
  let colHSum = 0
  let maxTileH = 0

  for (let copy = 0; copy < copiesX; copy++) {
    columns.forEach((seq, c) => {
      if (!seq.length) return
      const widths = seq.map((entry) =>
        entry.kind === 'text' ? tileW : Math.round(tileW * (scales[entry.imageIndex] ?? 1)),
      )
      const heights = seq.map((entry, r) => {
        if (entry.kind === 'text') return entry.variant === 'hero' ? heroBandH : noteBandH
        const img = images[entry.imageIndex]
        return Math.round(widths[r] * img.height / img.width)
      })
      const tallest = Math.max(...heights)
      maxTileH = Math.max(maxTileH, tallest)
      const total = heights.reduce((sum, h) => sum + h, 0)
      const spacing = Math.max(gap, Math.round(vh * 0.036))
      const period = Math.max(total + spacing * seq.length, vh + tallest + 48)
      const extraSpacing = (period - total) / seq.length

      // Anchor each lane so outer photographs naturally bleed past top and bottom
      // viewport edges while the center hero band sits calmly in the middle third.
      let first: number
      if (c === 1) {
        first = Math.round(vh * 0.5 - heights[0] - extraSpacing - heights[1] * 0.5)
      } else if (c === 0) {
        first = -Math.round(heights[0] * 0.34)
      } else if (c === 2) {
        first = -Math.round(heights[0] * 0.42)
      } else {
        first = -Math.round(heights[0] * 0.56)
      }

      if (!copy) colHSum += period
      const col = copy * columns.length + c
      for (let cycle = 0; cycle < 2; cycle++) {
        let y = first + cycle * period
        seq.forEach((entry, r) => {
          const width = widths[r]
          const height = heights[r]
          const offset = entry.kind === 'text' ? 0 : (c === 0 ? 1 : c === 2 ? -1 : 0) * (pitchX - width - gap) * .26
          const baseX = (col + .5) * pitchX - width / 2 + offset
          if (entry.kind === 'image') {
            slots.push({
              slotIndex: slots.length,
              kind: 'image',
              imageIndex: entry.imageIndex,
              image: images[entry.imageIndex],
              col,
              row: cycle * seq.length + r,
              baseX,
              baseY: y,
              width,
              height,
              colPeriodH: 2 * period,
              isPrimary: copy === 0 && cycle === 0,
            })
          } else {
            bands.push({
              bandIndex: bands.length,
              kind: entry.variant,
              col,
              row: cycle * seq.length + r,
              baseX,
              baseY: y,
              width,
              height,
              colPeriodH: 2 * period,
            })
          }
          y += height + extraSpacing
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
    bands,
  }
}

export interface GalleryController {
  setLayout: (layout: GalleryLayout, nodes: (HTMLElement | null)[], bandNodes?: (HTMLElement | null)[]) => void
  setActive: (active: boolean) => void
  setReducedMotion: (reduced: boolean) => void
  freeze: () => void
  unfreeze: () => void
  getCamera: () => { x: number; y: number }
  setCamera: (x: number, y: number) => void
  centerSlot: (slotIndex: number, immediate?: boolean) => void
  getSnapshot: (slotIndex: number) => SlotSnapshot | null
  pickAnchorSlot: () => SlotSnapshot | null
  setHiddenSlot: (slotIndex: number | null) => void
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
  let bandNodes: (HTMLElement | null)[] = []
  let active = false
  let reduced = false
  let frozen = false
  let camX = 0, camY = 0
  let initializedCamera = false
  let vx = 0, vy = 0, targetX = 0, targetY = 0
  let panTargetX: number | null = null
  let panTargetY: number | null = null

  // Per-tile hover scale (smooth, zero layout shift) & transition-only hidden slot
  let hoveredSlot = -1
  let hiddenSlot: number | null = null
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

  function computeBox(baseX: number, baseY: number, width: number, height: number, colPeriodH: number, scaleVal: number): TileTransform {
    const x = wrapCoord(baseX, camX, layout!.periodW, width)
    const y = wrapCoord(baseY, camY, colPeriodH, height)
    const margin = 120
    const visible =
      x + width > -margin && x < vw + margin && y + height > -margin && y < vh + margin

    if (reduced) {
      return { x, y, tz: 0, rotX: 0, rotY: 0, scale: 1, visible }
    }

    const cx = x + width * 0.5
    const cy = y + height * 0.5
    const nx = clamp((cx - vw * 0.5) / Math.max(1, vw * 0.56), -1.35, 1.35)
    const ny = clamp((cy - vh * 0.5) / Math.max(1, vh * 0.56), -1.35, 1.35)
    const r2 = nx * nx + ny * ny

    const bend = CFG.edgeBend
    const rotY = -nx * bend * 9.5
    const rotX = ny * bend * 7
    const tz = -r2 * (bend * 34)

    return {
      x, y,
      tz,
      rotX,
      rotY,
      scale: scaleVal,
      visible,
    }
  }

  function applyTransform(el: HTMLElement, tf: TileTransform) {
    el.style.transform = reduced
      ? `translate3d(${tf.x.toFixed(2)}px, ${tf.y.toFixed(2)}px, 0)`
      : `translate3d(${tf.x.toFixed(2)}px, ${tf.y.toFixed(2)}px, ${tf.tz.toFixed(1)}px) rotateX(${tf.rotX.toFixed(2)}deg) rotateY(${tf.rotY.toFixed(2)}deg) scale3d(${tf.scale.toFixed(4)}, ${tf.scale.toFixed(4)}, 1)`
  }

  function paint() {
    if (!layout) return
    for (let i = 0; i < layout.slots.length; i++) {
      const slot = layout.slots[i]
      const el = nodes[i]
      if (!el) continue
      const tf = computeBox(slot.baseX, slot.baseY, slot.width, slot.height, slot.colPeriodH, tileScales[i] ?? 1)
      lastTransforms[i] = tf
      // Offscreen primaries remain in the keyboard sequence. The wall
      // clips their paint without becoming a native scroll container.
      if (!tf.visible && !slot.isPrimary) {
        el.style.visibility = 'hidden'
        continue
      }
      el.style.visibility = ''
      el.style.opacity = hiddenSlot === i ? '0' : ''
      const zOrder = i === hoveredSlot ? '12' : '1'
      if (el.style.zIndex !== zOrder) el.style.zIndex = zOrder
      applyTransform(el, tf)
    }

    for (let i = 0; i < layout.bands.length; i++) {
      const band = layout.bands[i]
      const el = bandNodes[i]
      if (!el) continue
      const tf = computeBox(band.baseX, band.baseY, band.width, band.height, band.colPeriodH, 1)
      if (!tf.visible) {
        el.style.visibility = 'hidden'
        continue
      }
      el.style.visibility = ''
      applyTransform(el, tf)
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
    // The HUD rails and open dock should pause edge-panning cleanly.
    const over = (element: Element | null | undefined) => {
      const r = element?.getBoundingClientRect()
      return r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    }
    if (over(host.closest('.opening-stage')?.querySelector('.top-rail')) ||
        over(document.querySelector('.liquid-dock')) ||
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
    const tf = lastTransforms[slotIndex] ?? computeBox(slot.baseX, slot.baseY, slot.width, slot.height, slot.colPeriodH, tileScales[slotIndex] ?? 1)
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
    setLayout(nextLayout, nextNodes, nextBandNodes = []) {
      const prev = layout
      const prevVw = vw
      const prevVh = vh
      vw = host.clientWidth || window.innerWidth
      vh = host.clientHeight || window.innerHeight
      layout = nextLayout
      nodes = nextNodes
      bandNodes = nextBandNodes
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
    pickAnchorSlot() {
      if (!layout) return null
      // Deterministically pick the most central visible landscape print
      // (matching the 1.6:1 Contact FlipCard footprint best), falling back to closest visible print.
      let best: { snap: SlotSnapshot; score: number } | null = null
      for (let i = 0; i < layout.slots.length; i++) {
        const slot = layout.slots[i]
        const tf = lastTransforms[i] ?? computeBox(slot.baseX, slot.baseY, slot.width, slot.height, slot.colPeriodH, 1)
        const cx = tf.x + slot.width * 0.5
        const cy = tf.y + slot.height * 0.5
        const inView = tf.x + slot.width > 40 && tf.x < vw - 40 && tf.y + slot.height > 40 && tf.y < vh - 40
        if (!inView) continue
        const dist = Math.hypot(cx - vw * 0.5, cy - vh * 0.5)
        const isLandscape = slot.image.width > slot.image.height
        const score = dist - (isLandscape ? 320 : 0)
        if (!best || score < best.score) {
          const snap = getSnapshot(i)
          if (snap) best = { snap, score }
        }
      }
      if (best) return best.snap
      const fallback = layout.slots.find((s) => s.image.width > s.image.height) ?? layout.slots[0]
      return fallback ? getSnapshot(fallback.slotIndex) : null
    },
    setHiddenSlot(next) {
      if (hiddenSlot === next) return
      const prev = hiddenSlot
      hiddenSlot = next
      if (prev !== null && nodes[prev]) nodes[prev]!.style.opacity = ''
      if (hiddenSlot !== null && nodes[hiddenSlot]) nodes[hiddenSlot]!.style.opacity = '0'
    },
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
