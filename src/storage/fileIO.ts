import type { Pattern } from '../core/pattern'
import { fromFile, ImportError, toFile } from './format'

/** File name safe slug, keeps any letter (e.g. Cyrillic), 'pattern' if nothing is left. */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'pattern'
}

/** Download as <name>.pattern.json */
export function downloadPattern(p: Pattern): void {
  const json = JSON.stringify(toFile(p), null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${slugify(p.name)}.pattern.json`
  a.style.display = 'none'
  document.body.appendChild(a)
  try {
    a.click()
  } finally {
    a.remove()
    // next tick: some browsers cancel the download if revoked immediately
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}

/** Read and validate an uploaded file. Throws ImportError. */
export async function readPatternFile(file: File): Promise<Pattern> {
  const text = await file.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new ImportError('File is not valid JSON')
  }
  return fromFile(data)
}
