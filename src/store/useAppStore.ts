import { create } from 'zustand'
import { debounce } from '@/lib/debounce'
import type {
  AppConfig,
  AppData,
  CalendarEvent,
  QuickLink,
  TodoItem,
} from '@/types/data'

type SaveResult = { ok: true } | { ok: false; error?: string }

interface AppState extends AppData {
  hydrated: boolean
  lastError: string | null
  load: () => Promise<void>
  applyRemoteData: (data: AppData) => void
  clearError: () => void
  setTodos: (todos: TodoItem[]) => void
  setCalendar: (events: CalendarEvent[]) => void
  setLinks: (links: QuickLink[]) => void
  setConfig: (config: AppConfig) => void
  setTheme: (theme: AppConfig['theme']) => void
}

function report(
  set: (p: Partial<AppState>) => void,
  r: SaveResult,
  label: string,
) {
  if (!r.ok) {
    set({
      lastError: `${label} 保存失败${r.error ? `: ${r.error}` : ''}`,
    })
  }
}

export const useAppStore = create<AppState>((set, get) => {
  const dSetTodos = debounce((todos: TodoItem[]) => {
    void window.electronAPI
      .setTodos(todos)
      .then((r) => report(set, r, '待办'))
  }, 500)

  const dSetCalendar = debounce((events: CalendarEvent[]) => {
    void window.electronAPI
      .setCalendar(events)
      .then((r) => report(set, r, '日历'))
  }, 500)

  const dSetLinks = debounce((links: QuickLink[]) => {
    void window.electronAPI.setLinks(links).then((r) => report(set, r, '快捷工具'))
  }, 500)

  const dSetConfig = debounce((config: AppConfig) => {
    void window.electronAPI.setConfig(config).then((r) => report(set, r, '设置'))
  }, 500)

  return {
    hydrated: false,
    lastError: null,
    todos: [],
    calendar: [],
    links: [],
    config: { theme: 'light' },

    clearError: () => set({ lastError: null }),

    load: async () => {
      const data = await window.electronAPI.getData()
      document.documentElement.classList.toggle(
        'dark',
        data.config.theme === 'dark',
      )
      set({ ...data, hydrated: true })
    },

    applyRemoteData: (data) => {
      const prev = get()
      document.documentElement.classList.toggle(
        'dark',
        data.config.theme === 'dark',
      )
      set({
        todos: data.todos,
        calendar: data.calendar,
        links: data.links,
        config: data.config,
        hydrated: prev.hydrated || true,
      })
    },

    setTodos: (todos) => {
      set({ todos })
      dSetTodos(todos)
    },

    setCalendar: (calendar) => {
      set({ calendar })
      dSetCalendar(calendar)
    },

    setLinks: (links) => {
      set({ links })
      dSetLinks(links)
    },

    setConfig: (config) => {
      document.documentElement.classList.toggle('dark', config.theme === 'dark')
      set({ config })
      dSetConfig(config)
    },

    setTheme: (theme) => {
      get().setConfig({ ...get().config, theme })
    },
  }
})
