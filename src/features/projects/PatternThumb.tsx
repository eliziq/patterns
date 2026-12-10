import { useEffect, useRef } from 'react'
import type { Pattern } from '../../core/pattern'

type Props = { pattern: Pattern; size?: number }

/** Tiny preview, one canvas pixel per cell, scaled up with CSS. */
export function PatternThumb({ pattern, size = 48 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { width, height, cellAspect, palette, cells } = pattern

  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return // jsdom
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        ctx.fillStyle = palette[cells[y * width + x]] ?? '#ff00ff'
        ctx.fillRect(x, y, 1, 1)
      }
    }
  }, [width, height, palette, cells])

  const scale = size / Math.max(width * cellAspect, height)
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden
      data-testid="pattern-thumb"
      style={{
        width: Math.max(1, Math.round(width * cellAspect * scale)),
        height: Math.max(1, Math.round(height * scale)),
        imageRendering: 'pixelated',
      }}
    />
  )
}
