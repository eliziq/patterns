import { useEditor } from '../../state/editorStore'
import styles from './StatusBar.module.css'

export function StatusBar() {
  const pattern = useEditor((s) => s.pattern)
  const view = useEditor((s) => s.view)
  const hover = useEditor((s) => s.hover)
  if (!pattern) return null

  return (
    <footer className={styles.bar}>
      <span>
        {pattern.width} × {pattern.height}
      </span>
      {view && <span>{Math.round(view.scale)} px/cell</span>}
      <span data-testid="hover-cell">{hover ? `col ${hover.x + 1}, row ${hover.y + 1}` : ''}</span>
    </footer>
  )
}
