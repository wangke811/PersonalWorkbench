import path from 'node:path'
import fs from 'fs-extra'
import { JSONFilePreset } from 'lowdb/node'
import type {
  AppConfig,
  AppData,
  CalendarEvent,
  QuickLink,
  TodoItem,
} from '../src/types/data'

export const DATA_DIR = 'D:\\Project\\PersonalWorkbench'

const defaultConfig: AppConfig = { theme: 'light' }

export async function initDatabases() {
  await fs.ensureDir(DATA_DIR)

  const todosDb = await JSONFilePreset<TodoItem[]>(
    path.join(DATA_DIR, 'todos.json'),
    [],
  )
  const calendarDb = await JSONFilePreset<CalendarEvent[]>(
    path.join(DATA_DIR, 'calendar.json'),
    [],
  )
  const linksDb = await JSONFilePreset<QuickLink[]>(
    path.join(DATA_DIR, 'links.json'),
    [],
  )
  const configDb = await JSONFilePreset<AppConfig>(
    path.join(DATA_DIR, 'config.json'),
    defaultConfig,
  )

  return { todosDb, calendarDb, linksDb, configDb }
}

export type Database = Awaited<ReturnType<typeof initDatabases>>

export function aggregateData(db: Database): AppData {
  return {
    todos: db.todosDb.data,
    calendar: db.calendarDb.data,
    links: db.linksDb.data,
    config: db.configDb.data,
  }
}
