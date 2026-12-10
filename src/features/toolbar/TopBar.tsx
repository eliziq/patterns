import { RULER, zoomAt } from '../../core/viewport'
import { useEditor } from '../../state/editorStore'
import styles from './TopBar.module.css'

type Props = { onNew: () => void }

const ZOOM_STEP = 1.25

export function TopBar({ onNew }: Props) {
  const pattern = useEditor((s) => s.pattern)
  const view = useEditor((s) => s.view)
  const setView = useEditor((s) => s.setView)

  // zoom around top left of the grid area
  const zoom = (factor: number) => view && setView(zoomAt(view, factor, RULER, RULER))

  return (
    <header className={styles.bar}>
      <span className={styles.logo}>Patterns</span>
      <button onClick={onNew}>New</button>
      <span className={styles.sep} />
      <button onClick={() => zoom(1 / ZOOM_STEP)} disabled={!view} aria-label="Zoom out">
        −
      </button>
      <button onClick={() => zoom(ZOOM_STEP)} disabled={!view} aria-label="Zoom in">
        +
      </button>
      <button onClick={() => setView(null)} disabled={!view}>
        Fit
      </button>
      <span className={styles.title}>{pattern?.name}</span>
    </header>
  )
}
