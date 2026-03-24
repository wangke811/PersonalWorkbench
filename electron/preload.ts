import { contextBridge, ipcRenderer } from 'electron'
import type { AppConfig, AppData, CalendarEvent, QuickLink, TodoItem } from '../src/types/data'

export type SaveResult = { ok: true } | { ok: false; error?: string }

const api = {
  getData: (): Promise<AppData> => ipcRenderer.invoke('get-data'),
  setTodos: (data: TodoItem[]): Promise<SaveResult> =>
    ipcRenderer.invoke('set-todos', data),
  setCalendar: (data: CalendarEvent[]): Promise<SaveResult> =>
    ipcRenderer.invoke('set-calendar', data),
  setLinks: (data: QuickLink[]): Promise<SaveResult> =>
    ipcRenderer.invoke('set-links', data),
  setConfig: (data: AppConfig): Promise<SaveResult> =>
    ipcRenderer.invoke('set-config', data),
  openFolder: (): Promise<string | null> => ipcRenderer.invoke('open-folder'),
  openExternal: (url: string): Promise<void> =>
    ipcRenderer.invoke('open-external', url),
  exportBackup: (): Promise<
    { ok: true; path: string } | { ok: false; error?: string }
  > => ipcRenderer.invoke('export-backup'),
  onFileChanged: (handler: (data: AppData) => void) => {
    const listener = (_: unknown, data: AppData) => {
      handler(data)
    }
    ipcRenderer.on('file-changed', listener)
    return () => {
      ipcRenderer.removeListener('file-changed', listener)
    }
  },
}

contextBridge.exposeInMainWorld('electronAPI', api)

export type ElectronAPI = typeof api
