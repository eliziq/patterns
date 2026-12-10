import { useEffect, useState } from 'react'
import { useEditor } from '../../state/editorStore'
import { getLastOpenId, listProjects, loadProject } from '../../storage/projectsDb'

type Restore = {
  /** startup check finished */
  ready: boolean
  /** at least one saved project existed at startup */
  hasSaved: boolean
}

/** Reopen the last project on start. */
export function useRestore(): Restore {
  const [state, setState] = useState<Restore>({ ready: false, hasSaved: false })

  useEffect(() => {
    let cancelled = false
    void restore().then((hasSaved) => {
      if (!cancelled) setState({ ready: true, hasSaved })
    })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

async function restore(): Promise<boolean> {
  try {
    const id = getLastOpenId()
    const p = id ? await loadProject(id) : undefined
    if (p) {
      // the user may have created a pattern meanwhile
      if (!useEditor.getState().pattern) useEditor.getState().openPattern(p)
      return true
    }
    return (await listProjects()).length > 0
  } catch (e) {
    console.error('Restore failed', e)
    return false
  }
}
