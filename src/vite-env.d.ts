/// <reference types="vite/client" />

import type {
  AppConfig,
  AppData,
  CalendarEvent,
  QuickLink,
  TodoItem,
} from './types/data'

type SaveResult = { ok: true } | { ok: false; error?: string }

declare global {
  interface Window {
    electronAPI: {
      getData: () => Promise<AppData>
      setTodos: (data: TodoItem[]) => Promise<SaveResult>
      setCalendar: (data: CalendarEvent[]) => Promise<SaveResult>
      setLinks: (data: QuickLink[]) => Promise<SaveResult>
      setConfig: (data: AppConfig) => Promise<SaveResult>
      openFolder: () => Promise<string | null>
      openExternal: (url: string) => Promise<void>
      exportBackup: () => Promise<
        { ok: true; path: string } | { ok: false; error?: string }
      >
      onFileChanged: (handler: (data: AppData) => void) => () => void
    }
  }
}

export {}
