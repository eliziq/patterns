import { PalettePanel } from './PalettePanel'
import styles from './Sidebar.module.css'
import { ToolButtons } from './ToolButtons'

export function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <section className={styles.section}>
        <h3 className={styles.heading}>Tools</h3>
        <ToolButtons />
      </section>
      <PalettePanel />
    </aside>
  )
}
