import { useEditor } from '../../state/editorStore'
import { useSaveStatus } from '../persistence/useAutosave'
import styles from './StatusBar.module.css'

const SAVE_TEXT = { idle: '', saving: 'Saving...', saved: 'Saved', error: 'Not saved' }

export function StatusBar() {
  const pattern = useEditor((s) => s.pattern)
  const view = useEditor((s) => s.view)
  const hover = useEditor((s) => s.hover)
  const save = useSaveStatus((s) => s.status)
  if (!pattern) return null

  return (
    <footer className={styles.bar}>
      <span>
        {pattern.width} × {pattern.height}
      </span>
      {view && <span>{Math.round(view.scale)} px/cell</span>}
      <span data-testid="hover-cell">{hover ? `col ${hover.x + 1}, row ${hover.y + 1}` : ''}</span>
      <span
        className={`${styles.save} ${save === 'error' ? styles.error : ''}`}
        role="status"
        title={save === 'error' ? 'Changes could not be saved in this browser' : undefined}
      >
        {SAVE_TEXT[save]}
      </span>
    </footer>
  )
}
