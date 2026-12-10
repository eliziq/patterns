import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPattern, setCell } from '../core/pattern'
import { downloadPattern, readPatternFile, slugify } from './fileIO'
import { ImportError, toFile } from './format'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('slugify', () => {
  it('lowercases and dashes', () => {
    expect(slugify('My Cool Heart!')).toBe('my-cool-heart')
    expect(slugify('  --Rose__2--  ')).toBe('rose-2')
    expect(slugify('Ünïcode')).toBe('ünïcode')
    expect(slugify('Шарф зимовий')).toBe('шарф-зимовий')
  })

  it('falls back to pattern', () => {
    expect(slugify('')).toBe('pattern')
    expect(slugify('!!!')).toBe('pattern')
  })
})

describe('downloadPattern', () => {
  it('clicks an anchor with the slug file name and revokes the url', async () => {
    const p = setCell(createPattern({ name: 'Big Heart', width: 2, height: 1 }), 1, 0, 1)
    let blob: Blob | undefined
    const create = vi.fn((b: Blob) => {
      blob = b
      return 'blob:test'
    })
    const revoke = vi.fn()
    URL.createObjectURL = create as typeof URL.createObjectURL
    URL.revokeObjectURL = revoke

    let anchor: HTMLAnchorElement | undefined
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      anchor = this
    })

    downloadPattern(p)

    expect(anchor).toBeDefined()
    expect(anchor!.download).toBe('big-heart.pattern.json')
    expect(anchor!.getAttribute('href')).toBe('blob:test')
    expect(create).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:test'))
    expect(document.querySelector('a[download]')).toBeNull()
    expect(JSON.parse(await blob!.text())).toEqual(toFile(p))
  })
})

describe('readPatternFile', () => {
  it('reads a valid file', async () => {
    const p = setCell(createPattern({ name: 'Star', width: 3, height: 2 }), 2, 1, 1)
    const file = new File([JSON.stringify(toFile(p))], 'star.pattern.json', {
      type: 'application/json',
    })
    const back = await readPatternFile(file)
    expect(back.name).toBe('Star')
    expect(Array.from(back.cells)).toEqual(Array.from(p.cells))
  })

  it('rejects invalid JSON', async () => {
    const file = new File(['{nope'], 'bad.json')
    await expect(readPatternFile(file)).rejects.toThrow(ImportError)
    await expect(readPatternFile(file)).rejects.toThrow('File is not valid JSON')
  })

  it('rejects valid JSON that is not a pattern', async () => {
    const file = new File([JSON.stringify({ hello: 'world' })], 'other.json')
    await expect(readPatternFile(file)).rejects.toThrow(ImportError)
  })
})
