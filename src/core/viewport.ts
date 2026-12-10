/** Screen layout of the grid: px per cell + top left corner of the grid. */
export type View = {
  scale: number
  offsetX: number
  offsetY: number
}

export const RULER = 28
export const MIN_SCALE = 4
export const MAX_SCALE = 60
const PADDING = 16

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function fitView(cols: number, rows: number, width: number, height: number): View {
  const availW = width - RULER - PADDING * 2
  const availH = height - RULER - PADDING * 2
  const scale = clamp(Math.floor(Math.min(availW / cols, availH / rows)), MIN_SCALE, MAX_SCALE)
  return {
    scale,
    offsetX: Math.round(RULER + (width - RULER - cols * scale) / 2),
    offsetY: Math.round(RULER + (height - RULER - rows * scale) / 2),
  }
}

/** Cell under a screen point, may be outside the grid. */
export function screenToCellRaw(view: View, sx: number, sy: number): { x: number; y: number } {
  return {
    x: Math.floor((sx - view.offsetX) / view.scale),
    y: Math.floor((sy - view.offsetY) / view.scale),
  }
}

export function screenToCell(
  view: View,
  sx: number,
  sy: number,
  cols: number,
  rows: number,
): { x: number; y: number } | null {
  const { x, y } = screenToCellRaw(view, sx, sy)
  return x >= 0 && y >= 0 && x < cols && y < rows ? { x, y } : null
}

/** Zoom by factor around screen point (sx, sy). */
export function zoomAt(view: View, factor: number, sx: number, sy: number): View {
  const scale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE)
  if (scale === view.scale) return view
  const k = scale / view.scale
  return {
    scale,
    offsetX: sx - (sx - view.offsetX) * k,
    offsetY: sy - (sy - view.offsetY) * k,
  }
}

export function panBy(view: View, dx: number, dy: number): View {
  return { ...view, offsetX: view.offsetX + dx, offsetY: view.offsetY + dy }
}
