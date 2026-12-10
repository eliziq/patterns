import { useState } from 'react'
import { PatternCanvas } from './features/canvas/PatternCanvas'
import { useAutosave } from './features/persistence/useAutosave'
import { useRestore } from './features/persistence/useRestore'
import { NewProjectDialog } from './features/projects/NewProjectDialog'
import { ProjectsDialog } from './features/projects/ProjectsDialog'
import { useShortcuts } from './features/shortcuts/useShortcuts'
import { Sidebar } from './features/sidebar/Sidebar'
import { StatusBar } from './features/toolbar/StatusBar'
import { TopBar } from './features/toolbar/TopBar'
import { useEditor } from './state/editorStore'

type Dialog = 'new' | 'projects' | null

export default function App() {
  const hasPattern = useEditor((s) => s.pattern !== null)
  const newProject = useEditor((s) => s.newProject)
  const [dialog, setDialog] = useState<Dialog>(null)
  const { ready, hasSaved } = useRestore()
  useShortcuts()
  useAutosave()

  // with nothing open, fall back to the project list or the new dialog
  const fallback: Dialog = !ready || hasPattern ? null : hasSaved ? 'projects' : 'new'
  const shown = dialog ?? fallback
  const close = () => setDialog(null)
  // can go back when something is open, or to the list behind the new dialog
  const canCancelNew = hasPattern || hasSaved

  return (
    <div className="app">
      <TopBar onNew={() => setDialog('new')} onOpen={() => setDialog('projects')} />
      <main className="main">
        {hasPattern && <Sidebar />}
        {hasPattern ? (
          <PatternCanvas />
        ) : (
          ready && <p className="empty">Create a pattern to start</p>
        )}
      </main>
      <StatusBar />
      {shown === 'new' && (
        <NewProjectDialog
          onCreate={(input) => {
            newProject(input)
            close()
          }}
          onCancel={canCancelNew ? close : undefined}
        />
      )}
      {shown === 'projects' && (
        <ProjectsDialog
          onNew={() => setDialog('new')}
          onOpened={close}
          onClose={hasPattern ? close : undefined}
        />
      )}
    </div>
  )
}
