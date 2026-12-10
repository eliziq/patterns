import { Download, FolderOpen, Redo2, Undo2, ZoomIn, ZoomOut } from 'lucide-react'
import { RULER, zoomAt } from '../../core/viewport'
import { useEditor } from '../../state/editorStore'
import { downloadPattern } from '../../storage/fileIO'
import styles from './TopBar.module.css'

type Props = { onNew: () => void; onOpen: () => void }

const ZOOM_STEP = 1.25

export function TopBar({ onNew, onOpen }: Props) {
  const pattern = useEditor((s) => s.pattern)
  const view = useEditor((s) => s.view)
  const setView = useEditor((s) => s.setView)
  const canUndo = useEditor((s) => s.history.past.length > 0)
  const canRedo = useEditor((s) => s.history.future.length > 0)
  const undo = useEditor((s) => s.undo)
  const redo = useEditor((s) => s.redo)

  // zoom around top left of the grid area
  const zoom = (factor: number) => view && setView(zoomAt(view, factor, RULER, RULER))

  return (
    <header className={styles.bar}>
      <span className={styles.logo}>Patterns</span>
      <button onClick={onNew}>New</button>
      <button onClick={onOpen} title="Saved projects">
        <span className={styles.label}>
          <FolderOpen size={15} /> Open
        </span>
      </button>
      <button
        onClick={() => pattern && downloadPattern(pattern)}
        disabled={!pattern}
        title="Download as a file"
      >
        <span className={styles.label}>
          <Download size={15} /> Export
        </span>
      </button>
      <span className={styles.sep} />
      <button onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
        <Undo2 size={16} />
      </button>
      <button onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Y)">
        <Redo2 size={16} />
      </button>
      <span className={styles.sep} />
      <button
        onClick={() => zoom(1 / ZOOM_STEP)}
        disabled={!view}
        aria-label="Zoom out"
        title="Zoom out (Ctrl+wheel)"
      >
        <ZoomOut size={16} />
      </button>
      <button
        onClick={() => zoom(ZOOM_STEP)}
        disabled={!view}
        aria-label="Zoom in"
        title="Zoom in (Ctrl+wheel)"
      >
        <ZoomIn size={16} />
      </button>
      <button onClick={() => setView(null)} disabled={!view}>
        Fit
      </button>
      <span className={styles.title}>{pattern?.name}</span>
    </header>
  )
}
