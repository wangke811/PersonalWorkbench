import {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  dialog,
} from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import chokidar from 'chokidar'
import fs from 'fs-extra'
import {
  DATA_DIR,
  aggregateData,
  initDatabases,
  type Database,
} from './db.js'
import type {
  AppConfig,
  CalendarEvent,
  QuickLink,
  TodoItem,
} from '../src/types/data'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let mainWindow: BrowserWindow | null = null
let db: Database
let watcher: chokidar.FSWatcher | null = null
let reloadTimer: ReturnType<typeof setTimeout> | null = null

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  async function reloadDbsFromDisk() {
    try {
      await db.todosDb.read()
      await db.calendarDb.read()
      await db.linksDb.read()
      await db.configDb.read()
    } catch (e) {
      console.error('reloadDbsFromDisk', e)
      return
    }
    const data = aggregateData(db)
    BrowserWindow.getAllWindows().forEach((w) => {
      w.webContents.send('file-changed', data)
    })
  }

  function setupWatcher() {
    watcher?.close()
    watcher = chokidar.watch(path.join(DATA_DIR, '*.json'), {
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 200 },
    })
    watcher.on('all', () => {
      if (reloadTimer) clearTimeout(reloadTimer)
      reloadTimer = setTimeout(() => {
        void reloadDbsFromDisk()
      }, 350)
    })
  }

  function setupIpc() {
    ipcMain.handle('get-data', (): ReturnType<typeof aggregateData> => {
      return aggregateData(db)
    })

    ipcMain.handle('set-todos', async (_e, todos: TodoItem[]) => {
      try {
        db.todosDb.data = todos
        await db.todosDb.write()
        return { ok: true as const }
      } catch (e) {
        console.error(e)
        return { ok: false as const, error: String(e) }
      }
    })

    ipcMain.handle('set-calendar', async (_e, events: CalendarEvent[]) => {
      try {
        db.calendarDb.data = events
        await db.calendarDb.write()
        return { ok: true as const }
      } catch (e) {
        console.error(e)
        return { ok: false as const, error: String(e) }
      }
    })

    ipcMain.handle('set-links', async (_e, links: QuickLink[]) => {
      try {
        db.linksDb.data = links
        await db.linksDb.write()
        return { ok: true as const }
      } catch (e) {
        console.error(e)
        return { ok: false as const, error: String(e) }
      }
    })

    ipcMain.handle('set-config', async (_e, config: AppConfig) => {
      try {
        db.configDb.data = config
        await db.configDb.write()
        return { ok: true as const }
      } catch (e) {
        console.error(e)
        return { ok: false as const, error: String(e) }
      }
    })

    ipcMain.handle('open-folder', async () => {
      const err = await shell.openPath(DATA_DIR)
      return err || null
    })

    ipcMain.handle('open-external', async (_e, url: string) => {
      await shell.openExternal(url)
    })

    ipcMain.handle(
      'export-backup',
      async (): Promise<
        { ok: true; path: string } | { ok: false; error?: string }
      > => {
        const win = mainWindow ?? BrowserWindow.getFocusedWindow()
        const { canceled, filePaths } = await dialog.showOpenDialog(win ?? undefined, {
          properties: ['openDirectory', 'createDirectory'],
          title: '选择备份目标文件夹',
        })
        if (canceled || !filePaths[0]) return { ok: false }
        try {
          const dest = path.join(
            filePaths[0],
            `PersonalWorkbench-backup-${Date.now()}`,
          )
          await fs.copy(DATA_DIR, dest, { overwrite: false })
          return { ok: true, path: dest }
        } catch (e) {
          return { ok: false, error: String(e) }
        }
      },
    )
  }

  async function createWindow() {
    mainWindow = new BrowserWindow({
      width: 1320,
      height: 840,
      minWidth: 900,
      minHeight: 600,
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
      },
    })

    if (process.env.VITE_DEV_SERVER_URL) {
      await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
      mainWindow.webContents.openDevTools({ mode: 'detach' })
    } else {
      await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
    }

    mainWindow.on('closed', () => {
      mainWindow = null
    })
  }

  app.whenReady().then(async () => {
    db = await initDatabases()
    setupIpc()
    setupWatcher()
    await createWindow()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow()
  })

  app.on('window-all-closed', () => {
    watcher?.close()
    if (process.platform !== 'darwin') app.quit()
  })
}
