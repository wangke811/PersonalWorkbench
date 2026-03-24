import { FolderOpen, Moon, Sun, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useAppStore } from '@/store/useAppStore'

export function Header() {
  const theme = useAppStore((s) => s.config.theme)
  const setTheme = useAppStore((s) => s.setTheme)
  const isDark = theme === 'dark'

  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-border px-4">
      <div className="flex items-center gap-2">
        <span className="text-xl font-semibold tracking-tight">
          Personal Workbench
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Sun className="size-4 text-amber-500" />
          <Switch
            checked={isDark}
            onCheckedChange={(v) => setTheme(v ? 'dark' : 'light')}
            aria-label="深色模式"
          />
          <Moon className="size-4 text-slate-400" />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void window.electronAPI.openFolder()}
        >
          <FolderOpen className="size-4" />
          打开数据目录
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            const r = await window.electronAPI.exportBackup()
            if (r.ok) {
              useAppStore.setState({
                lastError: null,
              })
              alert(`已备份到：\n${r.path}`)
            } else if (r.ok === false && r.error) {
              useAppStore.setState({ lastError: r.error })
            }
          }}
        >
          <Package className="size-4" />
          导出备份
        </Button>
      </div>
    </header>
  )
}
