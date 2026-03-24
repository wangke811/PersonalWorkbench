export type Priority = 'high' | 'medium' | 'low'

export interface TodoItem {
  id: string
  title: string
  done: boolean
  priority: Priority
  /** ISO 8601 */
  dueAt?: string
  children?: TodoItem[]
}

export type EventCategory = 'work' | 'life' | 'study'

export interface CalendarEvent {
  id: string
  title: string
  category: EventCategory
  allDay: boolean
  /** YYYY-MM-DD when allDay */
  date?: string
  start?: string
  end?: string
}

export interface QuickLink {
  id: string
  label: string
  url: string
  iconEmoji?: string
  /** raw base64 without data: prefix; pair with iconMime for images */
  iconBase64?: string
  iconMime?: string
}

export interface AppConfig {
  theme: 'light' | 'dark'
}

export interface AppData {
  todos: TodoItem[]
  calendar: CalendarEvent[]
  links: QuickLink[]
  config: AppConfig
}
