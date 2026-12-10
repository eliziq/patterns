import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { fitView, panBy, screenToCell, screenToCellRaw, zoomAt } from '../../core/viewport'
import { useEditor } from '../../state/editorStore'
import { drawPattern } from './draw'
import styles from './PatternCanvas.module.css'

type Size = { width: number; height: number }

export function PatternCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<Size | null>(null)
  const [spaceDown, setSpaceDown] = useState(false)
  const [panning, setPanning] = useState(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)
  const painting = useRef(false)

  const pattern = useEditor((s) => s.pattern)
  const view = useEditor((s) => s.view)
  const hover = useEditor((s) => s.hover)
  const setView = useEditor((s) => s.setView)
  const setHover = useEditor((s) => s.setHover)
  const tool = useEditor((s) => s.tool)
  const beginStroke = useEditor((s) => s.beginStroke)
  const moveStroke = useEditor((s) => s.moveStroke)
  const endStroke = useEditor((s) => s.endStroke)
  const fillAt = useEditor((s) => s.fillAt)

  // track container size
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width: Math.floor(width), height: Math.floor(height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // fit when view was reset
  useEffect(() => {
    if (pattern && size && !view)
      setView(fitView(pattern.width, pattern.height, size.width, size.height))
  }, [pattern, size, view, setView])

  // render
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !size || !pattern || !view) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = size.width * dpr
    canvas.height = size.height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawPattern(ctx, { pattern, view, width: size.width, height: size.height, hover })
  }, [pattern, view, size, hover])

  // wheel: pan, ctrl + wheel: zoom (needs non passive listener)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const v = useEditor.getState().view
      if (!v) return
      const rect = canvas.getBoundingClientRect()
      const px = e.clientX - rect.left
      const py = e.clientY - rect.top
      let next = v
      if (e.ctrlKey || e.metaKey) {
        next = zoomAt(v, Math.exp(-e.deltaY * 0.002), px, py)
      } else {
        const dx = e.shiftKey ? e.deltaY : e.deltaX
        const dy = e.shiftKey ? 0 : e.deltaY
        next = panBy(v, -dx, -dy)
      }
      setView(next)
      // grid moved under the cursor
      const p = useEditor.getState().pattern
      if (p) setHover(screenToCell(next, px, py, p.width, p.height))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [setView, setHover])

  // space held = pan mode
  useEffect(() => {
    const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLInputElement
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping(e)) {
        e.preventDefault()
        setSpaceDown(true)
      }
    }
    const up = (e: KeyboardEvent) => e.code === 'Space' && setSpaceDown(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  function localPoint(e: PointerEvent) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button === 1 || (e.button === 0 && spaceDown)) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      lastPoint.current = { x: e.clientX, y: e.clientY }
      setPanning(true)
      return
    }
    if ((e.button !== 0 && e.button !== 2) || !pattern || !view) return

    // left = paint, right = erase
    const p = localPoint(e)
    const erase = e.button === 2
    if (tool === 'fill') {
      const cell = screenToCell(view, p.x, p.y, pattern.width, pattern.height)
      if (cell) fillAt(cell.x, cell.y, erase)
      return
    }
    const { x, y } = screenToCellRaw(view, p.x, p.y)
    e.currentTarget.setPointerCapture(e.pointerId)
    painting.current = true
    beginStroke(x, y, erase)
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (panning && lastPoint.current && view) {
      setView(panBy(view, e.clientX - lastPoint.current.x, e.clientY - lastPoint.current.y))
      lastPoint.current = { x: e.clientX, y: e.clientY }
      return
    }
    if (!pattern || !view) return
    const p = localPoint(e)
    if (painting.current) {
      const raw = screenToCellRaw(view, p.x, p.y)
      moveStroke(raw.x, raw.y)
    }
    const cell = screenToCell(view, p.x, p.y, pattern.width, pattern.height)
    if (cell?.x !== hover?.x || cell?.y !== hover?.y) setHover(cell)
  }

  function onPointerUp() {
    lastPoint.current = null
    setPanning(false)
    if (painting.current) {
      painting.current = false
      endStroke()
    }
  }

  const cursor = panning ? 'grabbing' : spaceDown ? 'grab' : 'crosshair'

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        style={{ cursor, width: size?.width, height: size?.height }}
        data-testid="pattern-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onLostPointerCapture={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        onPointerLeave={() => setHover(null)}
        onAuxClick={(e) => e.preventDefault()}
      />
    </div>
  )
}
