import { useEffect, useMemo, useState } from 'react'
import {
  addDays,
  eachDayOfInterval,
  endOfWeek,
  format,
  parseISO,
  startOfDay,
  startOfWeek,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { motion } from 'framer-motion'
import { Plus, Pencil } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAppStore } from '@/store/useAppStore'
import type { CalendarEvent, EventCategory } from '@/types/data'
import { newId } from '@/lib/id'

const catLabel: Record<EventCategory, string> = {
  work: '工作',
  life: '生活',
  study: '学习',
}

const catStyle: Record<EventCategory, string> = {
  work: 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-100',
  life: 'border-green-400 bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-100',
  study: 'border-orange-400 bg-orange-100 text-orange-900 dark:bg-orange-900/40 dark:text-orange-100',
}

function eventTouchesDay(ev: CalendarEvent, day: Date): boolean {
  const start = startOfDay(day)
  const next = addDays(start, 1)
  if (ev.allDay && ev.date) {
    return format(start, 'yyyy-MM-dd') === ev.date
  }
  if (!ev.start || !ev.end) return false
  const s = parseISO(ev.start)
  const e = parseISO(ev.end)
  return s < next && e >= start
}

function EventEditor({
  open,
  onOpenChange,
  initial,
  onSave,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial: CalendarEvent | null
  onSave: (ev: CalendarEvent) => void
}) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<EventCategory>('work')
  const [allDay, setAllDay] = useState(true)
  const [dateStr, setDateStr] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [startStr, setStartStr] = useState('')
  const [endStr, setEndStr] = useState('')

  useEffect(() => {
    if (!open) return
    if (initial) {
      setTitle(initial.title)
      setCategory(initial.category)
      setAllDay(initial.allDay)
      setDateStr(initial.date ?? format(new Date(), 'yyyy-MM-dd'))
      if (!initial.allDay && initial.start && initial.end) {
        setStartStr(format(parseISO(initial.start), "yyyy-MM-dd'T'HH:mm"))
        setEndStr(format(parseISO(initial.end), "yyyy-MM-dd'T'HH:mm"))
      } else {
        setStartStr('')
        setEndStr('')
      }
    } else {
      setTitle('')
      setCategory('work')
      setAllDay(true)
      setDateStr(format(new Date(), 'yyyy-MM-dd'))
      setStartStr('')
      setEndStr('')
    }
  }, [initial, open])

  const submit = () => {
    const id = initial?.id ?? newId()
    const t = title.trim() || '未命名'
    let ev: CalendarEvent
    if (allDay) {
      ev = {
        id,
        title: t,
        category,
        allDay: true,
        date: dateStr,
      }
    } else {
      if (!startStr || !endStr) return
      ev = {
        id,
        title: t,
        category,
        allDay: false,
        start: new Date(startStr).toISOString(),
        end: new Date(endStr).toISOString(),
      }
    }
    onSave(ev)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? '编辑事件' : '新建事件'}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid gap-1">
            <Label>标题</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid gap-1">
            <Label>类型</Label>
            <select
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
            >
              <option value="work">工作</option>
              <option value="life">生活</option>
              <option value="study">学习</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={allDay} onCheckedChange={setAllDay} id="allday" />
            <Label htmlFor="allday">全天</Label>
          </div>
          {allDay ? (
            <div className="grid gap-1">
              <Label>日期</Label>
              <Input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
              />
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label>开始</Label>
                <Input
                  type="datetime-local"
                  value={startStr}
                  onChange={(e) => setStartStr(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label>结束</Label>
                <Input
                  type="datetime-local"
                  value={endStr}
                  onChange={(e) => setEndStr(e.target.value)}
                />
              </div>
            </div>
          )}
          <Button type="button" onClick={submit}>
            保存
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CalendarView() {
  const calendar = useAppStore((s) => s.calendar)
  const setCalendar = useAppStore((s) => s.setCalendar)
  const [selected, setSelected] = useState<Date>(new Date())
  const [tab, setTab] = useState('month')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)

  const dayEvents = useMemo(
    () => calendar.filter((e) => eventTouchesDay(e, selected)),
    [calendar, selected],
  )

  const weekDays = useMemo(() => {
    const start = startOfWeek(selected, { weekStartsOn: 1 })
    const end = endOfWeek(selected, { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [selected])

  const monthMarkerDates = useMemo(() => {
    const keys = new Set<string>()
    for (const e of calendar) {
      if (e.allDay && e.date) keys.add(e.date)
      else if (e.start)
        keys.add(format(startOfDay(parseISO(e.start)), 'yyyy-MM-dd'))
    }
    return [...keys].map((d) => parseISO(`${d}T12:00:00`))
  }, [calendar])

  const upsert = (ev: CalendarEvent) => {
    const idx = calendar.findIndex((x) => x.id === ev.id)
    if (idx >= 0) {
      const next = [...calendar]
      next[idx] = ev
      setCalendar(next)
    } else {
      setCalendar([...calendar, ev])
    }
  }

  const openNew = () => {
    setEditing(null)
    setEditorOpen(true)
  }

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev)
    setEditorOpen(true)
  }

  return (
    <Card className="flex h-full min-h-0 flex-col border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg">日历</CardTitle>
          <Button size="sm" type="button" onClick={openNew}>
            <Plus className="size-4" />
            新建事件
          </Button>
        </div>
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="month">月</TabsTrigger>
            <TabsTrigger value="week">周</TabsTrigger>
            <TabsTrigger value="day">日</TabsTrigger>
          </TabsList>
          <TabsContent value="month" className="mt-3 space-y-3">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={(d) => d && setSelected(d)}
              locale={zhCN}
              modifiers={{
                hasEvent: monthMarkerDates,
              }}
              modifiersClassNames={{
                hasEvent: 'font-bold underline decoration-primary decoration-2',
              }}
            />
            <div>
              <p className="text-sm font-medium">
                {format(selected, 'yyyy年 M月 d日 EEEE', { locale: zhCN })}
              </p>
              <ul className="mt-2 space-y-1">
                {dayEvents.map((ev) => (
                  <motion.li
                    key={ev.id}
                    layout
                    className={`flex items-center justify-between rounded-md border px-2 py-1 text-sm ${catStyle[ev.category]}`}
                  >
                    <span>{ev.title}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      type="button"
                      onClick={() => openEdit(ev)}
                    >
                      <Pencil className="size-3" />
                    </Button>
                  </motion.li>
                ))}
              </ul>
            </div>
          </TabsContent>
          <TabsContent value="week" className="mt-3">
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
              {weekDays.map((d) => (
                <div key={d.toISOString()} className="truncate">
                  {format(d, 'E M/d', { locale: zhCN })}
                </div>
              ))}
            </div>
            <div className="mt-1 grid max-h-[280px] grid-cols-7 gap-1">
              {weekDays.map((d) => {
                const evs = calendar.filter((e) => eventTouchesDay(e, d))
                return (
                  <ScrollArea
                    key={d.toISOString()}
                    className="h-[260px] rounded-md border border-border bg-muted/30 p-1"
                  >
                    {evs.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        className={`mb-1 w-full rounded border px-1 py-0.5 text-left text-[10px] leading-tight ${catStyle[ev.category]}`}
                        onClick={() => {
                          setSelected(d)
                          openEdit(ev)
                        }}
                      >
                        {ev.title}
                      </button>
                    ))}
                  </ScrollArea>
                )
              })}
            </div>
          </TabsContent>
          <TabsContent value="day" className="mt-3">
            <p className="text-sm font-medium">
              {format(selected, 'yyyy-MM-dd EEEE', { locale: zhCN })}
            </p>
            <ul className="mt-2 space-y-2">
              {dayEvents.map((ev) => (
                <li
                  key={ev.id}
                  className={`rounded-md border px-3 py-2 text-sm ${catStyle[ev.category]}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{ev.title}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => openEdit(ev)}
                    >
                      编辑
                    </Button>
                  </div>
                  <p className="text-xs opacity-80">
                    {catLabel[ev.category]} ·{' '}
                    {ev.allDay
                      ? '全天'
                      : `${ev.start ? format(parseISO(ev.start), 'HH:mm') : ''} – ${ev.end ? format(parseISO(ev.end), 'HH:mm') : ''}`}
                  </p>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </CardHeader>
      <EventEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        initial={editing}
        onSave={upsert}
      />
    </Card>
  )
}
