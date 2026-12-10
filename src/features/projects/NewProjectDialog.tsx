import { useState, type FormEvent } from 'react'
import { MAX_SIZE, validateSize, type NewPatternInput } from '../../core/pattern'
import styles from './NewProjectDialog.module.css'

type Props = {
  onCreate: (input: NewPatternInput) => void
  onCancel?: () => void
}

export function NewProjectDialog({ onCreate, onCancel }: Props) {
  const [name, setName] = useState('')
  const [width, setWidth] = useState('40')
  const [height, setHeight] = useState('40')
  const [submitted, setSubmitted] = useState(false)

  const w = Number(width)
  const h = Number(height)
  const widthError = validateSize(w)
  const heightError = validateSize(h)

  function submit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (widthError || heightError) return
    onCreate({ name, width: w, height: h })
  }

  return (
    <div className={styles.backdrop}>
      <form
        className={styles.dialog}
        role="dialog"
        aria-labelledby="new-title"
        onSubmit={submit}
        noValidate
      >
        <h2 id="new-title">New pattern</h2>

        <label className={styles.field}>
          <span>Name</span>
          <input
            value={name}
            placeholder="Untitled"
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>

        <div className={styles.row}>
          <label className={styles.field}>
            <span>Width</span>
            <input
              type="number"
              min={1}
              max={MAX_SIZE}
              value={width}
              onChange={(e) => setWidth(e.target.value)}
            />
          </label>
          <span className={styles.times}>×</span>
          <label className={styles.field}>
            <span>Height</span>
            <input
              type="number"
              min={1}
              max={MAX_SIZE}
              value={height}
              onChange={(e) => setHeight(e.target.value)}
            />
          </label>
        </div>

        {submitted && (widthError || heightError) && (
          <p className={styles.error} role="alert">
            {widthError ? `Width: ${widthError}` : `Height: ${heightError}`}
          </p>
        )}

        <div className={styles.actions}>
          {onCancel && (
            <button type="button" className={styles.secondary} onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className={styles.primary}>
            Create
          </button>
        </div>
      </form>
    </div>
  )
}
