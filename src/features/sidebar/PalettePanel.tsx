import { Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { MAX_COLORS } from '../../core/pattern'
import { useEditor } from '../../state/editorStore'
import styles from './Sidebar.module.css'

const PRESETS = ['#c0392b', '#2e86de', '#f1c40f', '#27ae60', '#8e44ad', '#e67e22']

export function PalettePanel() {
  const palette = useEditor((s) => s.pattern?.palette ?? [])
  const color = useEditor((s) => s.color)
  const selectColor = useEditor((s) => s.selectColor)
  const addColor = useEditor((s) => s.addColor)
  const previewColor = useEditor((s) => s.previewColor)
  const commitColor = useEditor((s) => s.commitColor)
  const pickerRef = useRef<HTMLInputElement>(null)

  // native change fires when the picker closes; React onChange fires on every move
  useEffect(() => {
    const el = pickerRef.current
    el?.addEventListener('change', commitColor)
    return () => el?.removeEventListener('change', commitColor)
  }, [commitColor])

  const nextPreset = PRESETS.find((c) => !palette.includes(c)) ?? '#000000'

  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>Colors</h3>

      <label className={styles.current}>
        <input
          ref={pickerRef}
          type="color"
          aria-label="Edit selected color"
          value={palette[color] ?? '#000000'}
          onChange={(e) => previewColor(color, e.target.value)}
          onBlur={commitColor}
        />
        <span>{palette[color]}</span>
      </label>

      <div className={styles.swatches}>
        {palette.map((c, i) => (
          <button
            key={i}
            className={styles.swatch}
            style={{ background: c }}
            aria-label={`Color ${i + 1}`}
            title={i === 0 ? `Color 1 (background)` : `Color ${i + 1}`}
            aria-pressed={i === color}
            onClick={() => selectColor(i)}
          >
            <span>{i + 1}</span>
          </button>
        ))}
        <button
          className={styles.add}
          aria-label="Add color"
          title={`Add color (max ${MAX_COLORS})`}
          disabled={palette.length >= MAX_COLORS}
          onClick={() => addColor(nextPreset)}
        >
          <Plus size={16} />
        </button>
      </div>
    </section>
  )
}
