import 'fake-indexeddb/auto'
import { clear, createStore, set } from 'idb-keyval'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPattern, setCell, type Pattern } from '../core/pattern'
import {
  deleteProject,
  getLastOpenId,
  listProjects,
  loadProject,
  saveProject,
  setLastOpenId,
} from './projectsDb'

const store = createStore('patterns', 'projects')

function make(name: string, updatedAt: number): Pattern {
  return { ...createPattern({ name, width: 3, height: 2 }), updatedAt }
}

beforeEach(async () => {
  await clear(store)
  localStorage.clear()
})

describe('projectsDb', () => {
  it('starts empty', async () => {
    expect(await listProjects()).toEqual([])
  })

  it('saves and loads a project with Uint8Array cells', async () => {
    const p = setCell(make('One', 1), 1, 1, 1)
    await saveProject(p)
    const loaded = await loadProject(p.id)
    expect(loaded).toBeDefined()
    expect(loaded!.name).toBe('One')
    expect(loaded!.cells).toBeInstanceOf(Uint8Array)
    expect(Array.from(loaded!.cells)).toEqual(Array.from(p.cells))
  })

  it('returns undefined for missing id', async () => {
    expect(await loadProject('nope')).toBeUndefined()
  })

  it('overwrites by id', async () => {
    const p = make('One', 1)
    await saveProject(p)
    await saveProject({ ...p, name: 'Renamed', updatedAt: 2 })
    const all = await listProjects()
    expect(all).toHaveLength(1)
    expect(all[0].name).toBe('Renamed')
  })

  it('lists newest first', async () => {
    const a = make('A', 100)
    const b = make('B', 300)
    const c = make('C', 200)
    await saveProject(a)
    await saveProject(b)
    await saveProject(c)
    expect((await listProjects()).map((p) => p.name)).toEqual(['B', 'C', 'A'])
  })

  it('deletes', async () => {
    const a = make('A', 1)
    const b = make('B', 2)
    await saveProject(a)
    await saveProject(b)
    await deleteProject(a.id)
    expect(await loadProject(a.id)).toBeUndefined()
    expect((await listProjects()).map((p) => p.id)).toEqual([b.id])
  })

  it('skips corrupt records', async () => {
    const good = make('Good', 1)
    await saveProject(good)
    await set('bad1', { version: 1 }, store)
    await set('bad2', 'garbage', store)
    await set('bad3', null, store)
    expect((await listProjects()).map((p) => p.id)).toEqual([good.id])
    expect(await loadProject('bad1')).toBeUndefined()
    expect(await loadProject('bad2')).toBeUndefined()
  })

  it('converts plain array cells to Uint8Array', async () => {
    const p = make('Arr', 1)
    await set(p.id, { version: 1, pattern: { ...p, cells: [0, 1, 0, 1, 0, 1] } }, store)
    const loaded = await loadProject(p.id)
    expect(loaded!.cells).toBeInstanceOf(Uint8Array)
    expect(Array.from(loaded!.cells)).toEqual([0, 1, 0, 1, 0, 1])
  })
})

describe('last open id', () => {
  it('is null by default', () => {
    expect(getLastOpenId()).toBeNull()
  })

  it('stores and clears', () => {
    setLastOpenId('abc')
    expect(getLastOpenId()).toBe('abc')
    expect(localStorage.getItem('patterns:lastOpen')).toBe('abc')
    setLastOpenId(null)
    expect(getLastOpenId()).toBeNull()
    expect(localStorage.getItem('patterns:lastOpen')).toBeNull()
  })
})
