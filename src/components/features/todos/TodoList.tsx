import { useState } from 'react'
import { format, formatDistanceToNow, isPast, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAppStore } from '@/store/useAppStore'
import type { Priority, TodoItem } from '@/types/data'
import { newId } from '@/lib/id'

function mapTodos(
  items: TodoItem[],
  id: string,
  fn: (t: TodoItem) => TodoItem,
): TodoItem[] {
  return items.map((t) => {
    if (t.id === id) return fn(t)
    if (t.children?.length)
      return { ...t, children: mapTodos(t.children, id, fn) }
    return t
  })
}

function filterTodo(items: TodoItem[], id: string): TodoItem[] {
  return items
    .filter((t) => t.id !== id)
    .map((t) =>
      t.children?.length
        ? { ...t, children: filterTodo(t.children, id) }
        : t,
    )
}

const priorityLabel: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

function DueHint({ dueAt, done }: { dueAt?: string; done: boolean }) {
  if (!dueAt) return <span className="text-xs text-muted-foreground">无截止</span>
  try {
    const d = parseISO(dueAt)
    const expired = !done && isPast(d)
    return (
      <span
        className={
          expired
            ? 'text-xs font-medium text-red-500'
            : 'text-xs text-muted-foreground'
        }
      >
        {expired ? '已过期 · ' : ''}
        {formatDistanceToNow(d, { addSuffix: true, locale: zhCN })} ·{' '}
        {format(d, 'M/d HH:mm')}
      </span>
    )
  } catch {
    return null
  }
}

function TodoRow({
  item,
  depth,
}: {
  item: TodoItem
  depth: number
}) {
  const setTodos = useAppStore((s) => s.setTodos)
  const todos = useAppStore((s) => s.todos)

  const patch = (fn: (t: TodoItem) => TodoItem) => {
    setTodos(mapTodos(todos, item.id, fn))
  }

  const addChild = () => {
    const child: TodoItem = {
      id: newId(),
      title: '子任务',
      done: false,
      priority: 'medium',
    }
    patch((t) => ({
      ...t,
      children: [...(t.children ?? []), child],
    }))
  }

  const remove = () => {
    setTodos(filterTodo(todos, item.id))
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -6 }}
      style={{ marginLeft: depth * 12 }}
      className="space-y-1 border-b border-border/60 py-2 last:border-0"
    >
      <div className="flex items-start gap-2">
        <Checkbox
          checked={item.done}
          onCheckedChange={(v) => patch((t) => ({ ...t, done: !!v }))}
          className="mt-1"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                item.done
                  ? 'text-base text-muted-foreground line-through'
                  : 'text-base'
              }
            >
              {item.title}
            </span>
            <Badge
              variant={
                item.priority === 'high'
                  ? 'high'
                  : item.priority === 'medium'
                    ? 'medium'
                    : 'low'
              }
            >
              {priorityLabel[item.priority]}
            </Badge>
          </div>
          <DueHint dueAt={item.dueAt} done={item.done} />
          <div className="flex flex-wrap gap-2 pt-1">
            <Input
              className="h-8 max-w-[200px] text-xs"
              placeholder="标题"
              value={item.title}
              onChange={(e) => patch((t) => ({ ...t, title: e.target.value }))}
            />
            <select
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              value={item.priority}
              onChange={(e) =>
                patch((t) => ({
                  ...t,
                  priority: e.target.value as Priority,
                }))
              }
            >
              <option value="high">高</option>
              <option value="medium">中</option>
              <option value="low">低</option>
            </select>
            <Input
              className="h-8 max-w-[180px] text-xs"
              type="datetime-local"
              value={
                item.dueAt
                  ? format(parseISO(item.dueAt), "yyyy-MM-dd'T'HH:mm")
                  : ''
              }
              onChange={(e) => {
                const v = e.target.value
                patch((t) => ({
                  ...t,
                  dueAt: v
                    ? new Date(v).toISOString()
                    : undefined,
                }))
              }}
            />
            <Button variant="ghost" size="sm" type="button" onClick={addChild}>
              <Plus className="size-3" />
              子任务
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              className="text-destructive"
              onClick={remove}
            >
              <Trash2 className="size-3" />
            </Button>
          </div>
        </div>
      </div>
      {item.children?.map((ch) => (
        <TodoRow key={ch.id} item={ch} depth={depth + 1} />
      ))}
    </motion.div>
  )
}

export function TodoList() {
  const todos = useAppStore((s) => s.todos)
  const setTodos = useAppStore((s) => s.setTodos)
  const [draft, setDraft] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')

  const addRoot = () => {
    const t = draft.trim()
    if (!t) return
    setTodos([
      ...todos,
      {
        id: newId(),
        title: t,
        done: false,
        priority,
      },
    ])
    setDraft('')
  }

  return (
    <Card className="flex h-full min-h-0 flex-col border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">待办事项</CardTitle>
        <div className="flex flex-wrap gap-2 pt-2">
          <Input
            placeholder="新任务…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addRoot()}
            className="max-w-md"
          />
          <select
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="high">高优先级</option>
            <option value="medium">中</option>
            <option value="low">低</option>
          </select>
          <Button type="button" onClick={addRoot}>
            <Plus className="size-4" />
            添加
          </Button>
        </div>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 p-0">
        <ScrollArea className="h-[calc(100vh-60px-240px-8rem)] px-4">
          <div className="pr-3 pt-1">
            <AnimatePresence>
              {todos.map((item) => (
                <TodoRow key={item.id} item={item} depth={0} />
              ))}
            </AnimatePresence>
            {todos.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                暂无任务，在上方输入并添加
              </p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
