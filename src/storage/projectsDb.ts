import { createStore, del, get, set, values } from 'idb-keyval'
import type { Pattern } from '../core/pattern'

const RECORD_VERSION = 1
const LAST_OPEN_KEY = 'patterns:lastOpen'

type ProjectRecord = { version: number; pattern: Pattern }

let store: ReturnType<typeof createStore> | undefined

// Lazy so importing this module never touches IndexedDB.
function getStore() {
  store ??= createStore('patterns', 'projects')
  return store
}

/** Pattern from a stored record, or undefined if corrupt. */
function fromRecord(record: unknown): Pattern | undefined {
  if (typeof record !== 'object' || record === null) return undefined
  const p = (record as Partial<ProjectRecord>).pattern
  if (typeof p !== 'object' || p === null || typeof p.id !== 'string') return undefined
  const cells = p.cells instanceof Uint8Array ? p.cells : Uint8Array.from(p.cells ?? [])
  return { ...p, cells }
}

/** All saved projects, newest first. */
export async function listProjects(): Promise<Pattern[]> {
  const records = await values(getStore())
  return records
    .map(fromRecord)
    .filter((p): p is Pattern => p !== undefined)
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function loadProject(id: string): Promise<Pattern | undefined> {
  return fromRecord(await get(id, getStore()))
}

export async function saveProject(p: Pattern): Promise<void> {
  const record: ProjectRecord = { version: RECORD_VERSION, pattern: p }
  await set(p.id, record, getStore())
}

export async function deleteProject(id: string): Promise<void> {
  await del(id, getStore())
}

/** Id of the project to reopen on start (localStorage). */
export function getLastOpenId(): string | null {
  try {
    return localStorage.getItem(LAST_OPEN_KEY)
  } catch {
    return null
  }
}

export function setLastOpenId(id: string | null): void {
  try {
    if (id === null) localStorage.removeItem(LAST_OPEN_KEY)
    else localStorage.setItem(LAST_OPEN_KEY, id)
  } catch {
    // Storage unavailable (private mode); ignore.
  }
}
