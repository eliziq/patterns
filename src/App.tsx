import { useState } from 'react'
import { PatternCanvas } from './features/canvas/PatternCanvas'
import { NewProjectDialog } from './features/projects/NewProjectDialog'
import { useShortcuts } from './features/shortcuts/useShortcuts'
import { Sidebar } from './features/sidebar/Sidebar'
import { StatusBar } from './features/toolbar/StatusBar'
import { TopBar } from './features/toolbar/TopBar'
import { useEditor } from './state/editorStore'

export default function App() {
  const hasPattern = useEditor((s) => s.pattern !== null)
  const newProject = useEditor((s) => s.newProject)
  const [dialogOpen, setDialogOpen] = useState(false)
  useShortcuts()

  return (
    <div className="app">
      <TopBar onNew={() => setDialogOpen(true)} />
      <main className="main">
        {hasPattern && <Sidebar />}
        {hasPattern ? <PatternCanvas /> : <p className="empty">Create a pattern to start</p>}
      </main>
      <StatusBar />
      {(dialogOpen || !hasPattern) && (
        <NewProjectDialog
          onCreate={(input) => {
            newProject(input)
            setDialogOpen(false)
          }}
          onCancel={hasPattern ? () => setDialogOpen(false) : undefined}
        />
      )}
    </div>
  )
}
