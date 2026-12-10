import { FileUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Pattern } from '../../core/pattern'
import { useEditor } from '../../state/editorStore'
import { readPatternFile } from '../../storage/fileIO'
import { ImportError } from '../../storage/format'
import { deleteProject, listProjects, saveProject, setLastOpenId } from '../../storage/projectsDb'
import dialog from './NewProjectDialog.module.css'
import styles from './ProjectsDialog.module.css'
import { formatDate } from './formatDate'
import { PatternThumb } from './PatternThumb'

type Props = {
  onNew: () => void
  /** close without opening anything; omitted when nothing is open */
  onClose?: () => void
  /** called after a project was opened or imported */
  onOpened: () => void
}

export function ProjectsDialog({ onNew, onClose, onOpened }: Props) {
  const openPattern = useEditor((s) => s.openPattern)
  const current = useEditor((s) => s.pattern)
  const [projects, setProjects] = useState<Pattern[] | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const apply = useCallback((list: Pattern[] | null) => {
    setProjects(list ?? [])
    if (!list) setError('Could not load saved projects')
  }, [])

  const fail = (message: string) => (e: unknown) => {
    console.error(e)
    setError(message)
  }

  const refresh = async () => apply(await loadList())

  useEffect(() => {
    let live = true
    void loadList().then((list) => live && apply(list))
    return () => {
      live = false
    }
  }, [apply])

  // the open pattern may have unsaved edits, show those
  const rows = projects?.map((p) => (current && p.id === current.id ? current : p))

  function open(p: Pattern) {
    if (p.id !== current?.id) openPattern(p)
    onOpened()
  }

  async function rename(p: Pattern, name: string) {
    setRenaming(null)
    const trimmed = name.trim() || 'Untitled'
    if (trimmed === p.name) return
    const { pattern, renamePattern } = useEditor.getState()
    if (pattern?.id === p.id) {
      renamePattern(trimmed)
      await saveProject(useEditor.getState().pattern!)
    } else {
      await saveProject({ ...p, name: trimmed, updatedAt: Date.now() })
    }
    await refresh()
  }

  async function remove(p: Pattern) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return
    if (useEditor.getState().pattern?.id === p.id) {
      // close first so autosave drops its pending save
      useEditor.getState().closePattern()
      setLastOpenId(null)
    }
    await deleteProject(p.id)
    await refresh()
  }

  async function importFile(file: File) {
    setError(null)
    try {
      const p = await readPatternFile(file)
      await saveProject(p)
      openPattern(p)
      onOpened()
    } catch (e) {
      if (e instanceof ImportError) setError(e.message)
      else {
        console.error(e)
        setError('Could not import this file')
      }
    }
  }

  return (
    <div className={dialog.backdrop}>
      <div
        className={`${dialog.dialog} ${styles.wide}`}
        role="dialog"
        aria-labelledby="projects-title"
      >
        <div className={styles.header}>
          <h2 id="projects-title">Projects</h2>
          <button type="button" className={dialog.secondary} onClick={onNew}>
            <Plus size={14} /> New pattern
          </button>
          <button
            type="button"
            className={dialog.secondary}
            onClick={() => fileInput.current?.click()}
          >
            <FileUp size={14} /> Import file
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            data-testid="import-input"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void importFile(file)
            }}
          />
        </div>

        {error && (
          <p className={dialog.error} role="alert">
            {error}
          </p>
        )}

        {rows && rows.length === 0 && (
          <p className={styles.empty}>
            No saved projects yet. Create a new pattern or import a file.
          </p>
        )}

        {rows && rows.length > 0 && (
          <ul className={styles.list}>
            {rows.map((p) => (
              <li key={p.id} className={styles.item}>
                <button
                  type="button"
                  className={styles.thumb}
                  onClick={() => open(p)}
                  tabIndex={-1}
                  aria-hidden
                >
                  <PatternThumb pattern={p} />
                </button>
                <div className={styles.info}>
                  {renaming === p.id ? (
                    <RenameInput
                      initial={p.name}
                      onSubmit={(name) => void rename(p, name).catch(fail('Could not rename'))}
                      onCancel={() => setRenaming(null)}
                    />
                  ) : (
                    <span className={styles.name}>
                      {p.name}
                      {p.id === current?.id && <span className={styles.badge}>open</span>}
                    </span>
                  )}
                  <span className={styles.meta}>
                    {p.width} × {p.height} · {formatDate(p.updatedAt)}
                  </span>
                </div>
                <div className={styles.actions}>
                  <button type="button" className={dialog.primary} onClick={() => open(p)}>
                    Open
                  </button>
                  <button
                    type="button"
                    className={styles.icon}
                    aria-label={`Rename ${p.name}`}
                    title="Rename"
                    onClick={() => setRenaming(p.id)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.icon} ${styles.danger}`}
                    aria-label={`Delete ${p.name}`}
                    title="Delete"
                    onClick={() => void remove(p).catch(fail('Could not delete'))}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {onClose && (
          <div className={dialog.actions}>
            <button type="button" className={dialog.secondary} onClick={onClose}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** null on failure */
async function loadList(): Promise<Pattern[] | null> {
  try {
    return await listProjects()
  } catch (e) {
    console.error(e)
    return null
  }
}

type RenameProps = {
  initial: string
  onSubmit: (name: string) => void
  onCancel: () => void
}

/** Enter saves, Escape or blur cancels. */
function RenameInput({ initial, onSubmit, onCancel }: RenameProps) {
  const [value, setValue] = useState(initial)

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') onSubmit(value)
    else if (e.key === 'Escape') {
      e.stopPropagation()
      onCancel()
    }
  }

  return (
    <input
      className={styles.rename}
      aria-label="Project name"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={onCancel}
      onFocus={(e) => e.target.select()}
      autoFocus
    />
  )
}
