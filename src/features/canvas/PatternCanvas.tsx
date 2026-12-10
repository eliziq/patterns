import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { fitView, panBy, screenToCell, zoomAt } from '../../core/viewport'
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

  const pattern = useEditor((s) => s.pattern)
  const view = useEditor((s) => s.view)
  const hover = useEditor((s) => s.hover)
  const setView = useEditor((s) => s.setView)
  const setHover = useEditor((s) => s.setHover)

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
      if (e.ctrlKey || e.metaKey) {
        const rect = canvas.getBoundingClientRect()
        setView(zoomAt(v, Math.exp(-e.deltaY * 0.002), e.clientX - rect.left, e.clientY - rect.top))
      } else {
        const dx = e.shiftKey ? e.deltaY : e.deltaX
        const dy = e.shiftKey ? 0 : e.deltaY
        setView(panBy(v, -dx, -dy))
      }
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [setView])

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
    }
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (panning && lastPoint.current && view) {
      setView(panBy(view, e.clientX - lastPoint.current.x, e.clientY - lastPoint.current.y))
      lastPoint.current = { x: e.clientX, y: e.clientY }
      return
    }
    if (!pattern || !view) return
    const p = localPoint(e)
    const cell = screenToCell(view, p.x, p.y, pattern.width, pattern.height)
    if (cell?.x !== hover?.x || cell?.y !== hover?.y) setHover(cell)
  }

  function onPointerUp() {
    lastPoint.current = null
    setPanning(false)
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
        onPointerLeave={() => setHover(null)}
        onAuxClick={(e) => e.preventDefault()}
      />
    </div>
  )
}
