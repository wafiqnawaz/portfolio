// Tonal underprint and glyphs are sampled from the same decoded WebP.
// Keep the native pixel grid so fine curls retain their original alpha.
const RAMP = '.:-=+*#%@'

export interface AsciiPortraitCache {
  canvas: HTMLCanvasElement
  width: number
  height: number
  cols: number
  rows: number
  alpha: Float32Array
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

/** Fast separable box blur on a Float32Array luminance buffer (radius = r). */
function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h)
  const dst = new Float32Array(w * h)
  const inv = 1 / (r * 2 + 1)

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const row = y * w
    let sum = src[row] * (r + 1)
    for (let x = 1; x <= r; x++) sum += src[row + Math.min(w - 1, x)]
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum * inv
      const addX = Math.min(w - 1, x + r + 1)
      const subX = Math.max(0, x - r)
      sum += src[row + addX] - src[row + subX]
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sum = tmp[x] * (r + 1)
    for (let y = 1; y <= r; y++) sum += tmp[Math.min(h - 1, y) * w + x]
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum * inv
      const addY = Math.min(h - 1, y + r + 1)
      const subY = Math.max(0, y - r)
      sum += tmp[addY * w + x] - tmp[subY * w + x]
    }
  }
  return dst
}

/**
 * Generates an aligned offscreen ASCII canvas matching the exact crop and alpha
 * of the provided portrait image element.
 */
export function buildAsciiPortrait(
  img: HTMLImageElement,
  cssWidth: number,
  cssHeight: number,
): AsciiPortraitCache | null {
  if (!img.complete || img.naturalWidth === 0 || cssWidth < 40 || cssHeight < 40) return null

  const w = img.naturalWidth
  const h = img.naturalHeight
  const cellCssW = Math.max(5, Math.min(6.5, cssWidth / 116))
  const cellCssH = cellCssW * 1.24
  const cols = Math.max(24, Math.round(cssWidth / cellCssW))
  const rows = Math.max(24, Math.round(cssHeight / cellCssH))
  const cellW = w / cols
  const cellH = h / rows

  // 1. Sample exact image luminance & alpha at grid resolution
  const sampleCanvas = document.createElement('canvas')
  sampleCanvas.width = cols
  sampleCanvas.height = rows
  const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })
  if (!sCtx) return null
  sCtx.imageSmoothingEnabled = true
  sCtx.imageSmoothingQuality = 'high'
  sCtx.drawImage(img, 0, 0, cols, rows)
  const { data } = sCtx.getImageData(0, 0, cols, rows)

  const count = cols * rows
  const lum = new Float32Array(count)
  const alpha = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const o = i * 4
    const a = data[o + 3] / 255
    alpha[i] = a
    lum[i] = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255
  }

  // 2. Local contrast boost (unsharp luminance) + subtle Sobel edge magnitude
  const blurred = boxBlur(lum, cols, rows, 3)

  // Retain photographic shading between glyphs. A uniform white paper layer
  // would make even the darkest jacket read as a bright circular patch.
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')
  if (!ctx) return null

  ctx.drawImage(img, 0, 0)
  const print = ctx.getImageData(0, 0, w, h)
  const pixels = print.data
  for (let i = 0; i < pixels.length; i += 4) {
    const tone = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
    const value = Math.max(3, tone * 1.10 - 14)
    pixels[i] = value
    pixels[i + 1] = value + 2
    pixels[i + 2] = value + 4
  }
  ctx.putImageData(print, 0, 0)

  // Source-atop preserves the cutout alpha even for translucent hair.
  ctx.globalCompositeOperation = 'source-atop'
  ctx.font = `500 ${(cellH * 1.15).toFixed(2)}px "IBM Plex Mono", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const maxIdx = RAMP.length - 1

  for (let y = 0; y < rows; y++) {
    const cy = (y + 0.5) * cellH
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x
      if (alpha[i] < 0.28) continue

      // Local contrast detail (separates eyes, eyebrows, nose bridge, lips, hair texture, lapels)
      const detail = lum[i] - blurred[i]

      // Central-difference Sobel gradient magnitude on luminance
      const lx = lum[y * cols + Math.max(0, x - 1)]
      const rx = lum[y * cols + Math.min(cols - 1, x + 1)]
      const uy = lum[Math.max(0, y - 1) * cols + x]
      const dy = lum[Math.min(rows - 1, y + 1) * cols + x]
      const edge = alpha[i] > 0.55 ? Math.min(0.28, Math.hypot(rx - lx, dy - uy) * 1.15) : 0

      const tone = clamp01(lum[i] + detail * 0.85)
      const density = clamp01(Math.pow(tone, 0.65) + edge)
      const ch = RAMP[Math.round(density * maxIdx)]
      ctx.fillStyle = tone > 0.56 ? '#020304' : '#eef4f8'
      ctx.globalAlpha = tone > 0.56 ? 0.62 : 0.36 + density * 0.46
      ctx.fillText(ch, (x + 0.5) * cellW, cy)
    }
  }

  return { canvas: out, width: w, height: h, cols, rows, alpha }
}
