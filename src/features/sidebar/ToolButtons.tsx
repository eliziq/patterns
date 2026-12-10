import { Eraser, PaintBucket, Pencil, type LucideIcon } from 'lucide-react'
import { useEditor, type Tool } from '../../state/editorStore'
import styles from './Sidebar.module.css'

const TOOLS: { id: Tool; label: string; key: string; Icon: LucideIcon }[] = [
  { id: 'pencil', label: 'Pencil', key: 'B', Icon: Pencil },
  { id: 'eraser', label: 'Eraser', key: 'E', Icon: Eraser },
  { id: 'fill', label: 'Fill', key: 'G', Icon: PaintBucket },
]

export function ToolButtons() {
  const tool = useEditor((s) => s.tool)
  const setTool = useEditor((s) => s.setTool)

  return (
    <div className={styles.tools}>
      {TOOLS.map(({ id, label, key, Icon }) => (
        <button
          key={id}
          className={styles.tool}
          aria-label={`${label} (${key})`}
          title={`${label} (${key})`}
          aria-pressed={tool === id}
          onClick={() => setTool(id)}
        >
          <Icon size={18} />
        </button>
      ))}
    </div>
  )
}
