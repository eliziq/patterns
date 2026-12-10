import { useEffect } from 'react'
import { create } from 'zustand'
import type { Pattern } from '../../core/pattern'
import { useEditor } from '../../state/editorStore'
import { saveProject, setLastOpenId } from '../../storage/projectsDb'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export const useSaveStatus = create<{ status: SaveStatus }>()(() => ({ status: 'idle' }))

const setStatus = (status: SaveStatus) => useSaveStatus.setState({ status })

export const AUTOSAVE_DELAY = 400

/** Save the open pattern shortly after it changes. */
export function useAutosave(delay = AUTOSAVE_DELAY) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let pending: Pattern | null = null
    // what is already stored or scheduled, so mount does not resave it
    let last = useEditor.getState().pattern
    let seq = 0

    const persist = async (p: Pattern) => {
      const n = ++seq
      try {
        await saveProject(p)
        setLastOpenId(p.id)
        if (n === seq) setStatus('saved')
      } catch (e) {
        console.error('Autosave failed', e)
        if (n === seq) setStatus('error')
      }
    }

    const flush = () => {
      clearTimeout(timer)
      timer = undefined
      const p = pending
      pending = null
      if (p) void persist(p)
    }

    const unsubscribe = useEditor.subscribe(({ pattern, stroke }) => {
      if (stroke || pattern === last) return
      last = pattern
      if (!pattern) {
        // closed (deleted): drop the pending save so it is not resurrected
        clearTimeout(timer)
        pending = null
        setStatus('idle')
        return
      }
      if (pending && pending.id !== pattern.id) flush()
      pending = pattern
      setStatus('saving')
      clearTimeout(timer)
      timer = setTimeout(flush, delay)
    })

    window.addEventListener('beforeunload', flush)
    return () => {
      window.removeEventListener('beforeunload', flush)
      unsubscribe()
      flush()
    }
  }, [delay])
}
