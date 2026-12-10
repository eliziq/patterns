import type { Pattern } from '../../core/pattern'
import { RULER, type View } from '../../core/viewport'

export const theme = {
  surface: '#141416',
  ruler: '#1c1c1e',
  rulerText: '#9a9aa2',
  rulerTick: '#4a4a50',
  line: 'rgba(0,0,0,0.14)',
  line5: 'rgba(0,0,0,0.32)',
  line10: 'rgba(0,0,0,0.55)',
  hover: '#4f7cff',
}

type Range = { x0: number; y0: number; x1: number; y1: number }

export function labelStep(scale: number): number {
  return scale < 8 ? 10 : 5
}

export function visibleRange(view: View, cols: number, rows: number, w: number, h: number): Range {
  return {
    x0: Math.max(0, Math.floor(-view.offsetX / view.scale)),
    y0: Math.max(0, Math.floor(-view.offsetY / view.scale)),
    x1: Math.min(cols, Math.ceil((w - view.offsetX) / view.scale)),
    y1: Math.min(rows, Math.ceil((h - view.offsetY) / view.scale)),
  }
}

type DrawInput = {
  pattern: Pattern
  view: View
  width: number
  height: number
  hover: { x: number; y: number } | null
}

export function drawPattern(ctx: CanvasRenderingContext2D, input: DrawInput) {
  const { pattern, view, width, height, hover } = input
  const { scale, offsetX, offsetY } = view
  const r = visibleRange(view, pattern.width, pattern.height, width, height)

  ctx.fillStyle = theme.surface
  ctx.fillRect(0, 0, width, height)

  // cells
  for (let y = r.y0; y < r.y1; y++) {
    for (let x = r.x0; x < r.x1; x++) {
      ctx.fillStyle = pattern.palette[pattern.cells[y * pattern.width + x]] ?? '#ff00ff'
      ctx.fillRect(offsetX + x * scale, offsetY + y * scale, scale + 0.5, scale + 0.5)
    }
  }

  drawGridLines(ctx, pattern, view, r)

  if (hover) {
    ctx.strokeStyle = theme.hover
    ctx.lineWidth = 2
    ctx.strokeRect(offsetX + hover.x * scale, offsetY + hover.y * scale, scale, scale)
  }

  drawRulers(ctx, pattern, view, width, height)
}

function lineStyle(i: number): string {
  if (i % 10 === 0) return theme.line10
  if (i % 5 === 0) return theme.line5
  return theme.line
}

function drawGridLines(ctx: CanvasRenderingContext2D, p: Pattern, view: View, r: Range) {
  const { scale, offsetX, offsetY } = view
  const top = offsetY + r.y0 * scale
  const bottom = offsetY + r.y1 * scale
  const left = offsetX + r.x0 * scale
  const right = offsetX + r.x1 * scale
  ctx.lineWidth = 1

  for (let i = r.x0; i <= r.x1; i++) {
    const edge = i === 0 || i === p.width
    if (scale < 6 && i % 5 !== 0 && !edge) continue
    ctx.strokeStyle = edge ? theme.line10 : lineStyle(i)
    const x = Math.round(offsetX + i * scale) + 0.5
    ctx.beginPath()
    ctx.moveTo(x, top)
    ctx.lineTo(x, bottom)
    ctx.stroke()
  }

  for (let i = r.y0; i <= r.y1; i++) {
    const edge = i === 0 || i === p.height
    if (scale < 6 && i % 5 !== 0 && !edge) continue
    ctx.strokeStyle = edge ? theme.line10 : lineStyle(i)
    const y = Math.round(offsetY + i * scale) + 0.5
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(right, y)
    ctx.stroke()
  }
}

function drawRulers(ctx: CanvasRenderingContext2D, p: Pattern, view: View, w: number, h: number) {
  const { scale, offsetX, offsetY } = view
  const step = labelStep(scale)

  ctx.fillStyle = theme.ruler
  ctx.fillRect(0, 0, w, RULER)
  ctx.fillRect(0, 0, RULER, h)

  ctx.font = '10px system-ui, sans-serif'
  ctx.fillStyle = theme.rulerText
  ctx.strokeStyle = theme.rulerTick
  ctx.lineWidth = 1

  // top: columns, 1 based
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 1; i <= p.width; i++) {
    const cx = offsetX + (i - 0.5) * scale
    if (cx < RULER || cx > w) continue
    const labeled = i % step === 0 || i === 1
    const x = Math.round(cx) + 0.5
    ctx.beginPath()
    ctx.moveTo(x, RULER - (labeled ? 7 : 4))
    ctx.lineTo(x, RULER)
    ctx.stroke()
    if (labeled) ctx.fillText(String(i), cx, RULER / 2 - 2)
  }

  // left: rows, 1 based
  ctx.textAlign = 'right'
  for (let i = 1; i <= p.height; i++) {
    const cy = offsetY + (i - 0.5) * scale
    if (cy < RULER || cy > h) continue
    const labeled = i % step === 0 || i === 1
    const y = Math.round(cy) + 0.5
    ctx.beginPath()
    ctx.moveTo(RULER - (labeled ? 7 : 4), y)
    ctx.lineTo(RULER, y)
    ctx.stroke()
    if (labeled) ctx.fillText(String(i), RULER - 9, cy)
  }

  // corner
  ctx.fillStyle = theme.ruler
  ctx.fillRect(0, 0, RULER, RULER)
}
