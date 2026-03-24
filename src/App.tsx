import { useEffect } from 'react'
import { X } from 'lucide-react'
import { Header } from '@/components/layout/Header'
import { TodoList } from '@/components/features/todos/TodoList'
import { CalendarView } from '@/components/features/calendar/CalendarView'
import { LinkGrid } from '@/components/features/links/LinkGrid'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/useAppStore'

export default function App() {
  const load = useAppStore((s) => s.load)
  const applyRemoteData = useAppStore((s) => s.applyRemoteData)
  const lastError = useAppStore((s) => s.lastError)
  const clearError = useAppStore((s) => s.clearError)

  useEffect(() => {
    void load()
    return window.electronAPI.onFileChanged((data) => {
      applyRemoteData(data)
    })
  }, [load, applyRemoteData])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-50">
      {lastError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 border-b border-destructive/40 bg-destructive/15 px-4 py-2 text-sm text-destructive"
        >
          <span>{lastError}</span>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 shrink-0"
            type="button"
            onClick={() => clearError()}
            aria-label="关闭"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}
      <Header />
      <main className="flex min-h-0 flex-1 flex-row gap-4 overflow-hidden p-4">
        <div className="w-[40%] min-w-0 shrink-0">
          <TodoList />
        </div>
        <div className="min-w-0 flex-1">
          <CalendarView />
        </div>
      </main>
      <LinkGrid />
    </div>
  )
}
