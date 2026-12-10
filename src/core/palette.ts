import { MAX_COLORS } from './pattern'

export function addColor(palette: string[], hex: string): string[] | null {
  if (palette.length >= MAX_COLORS) return null
  return [...palette, hex.toLowerCase()]
}

export function setColor(palette: string[], index: number, hex: string): string[] {
  const color = hex.toLowerCase()
  if (index < 0 || index >= palette.length || palette[index] === color) return palette
  return palette.map((c, i) => (i === index ? color : c))
}
