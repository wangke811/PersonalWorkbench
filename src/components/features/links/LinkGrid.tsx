import { useRef, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Link2, Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAppStore } from '@/store/useAppStore'
import type { QuickLink } from '@/types/data'
import { newId } from '@/lib/id'

function SortableLink({ item }: { item: QuickLink }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const open = () => {
    void window.electronAPI.openExternal(item.url)
  }

  const icon =
    item.iconEmoji ? (
      <span className="text-2xl">{item.iconEmoji}</span>
    ) : item.iconBase64 ? (
      <img
        alt=""
        className="size-10 rounded-md object-cover"
        src={
          item.iconMime
            ? `data:${item.iconMime};base64,${item.iconBase64}`
            : `data:image/png;base64,${item.iconBase64}`
        }
      />
    ) : (
      <Link2 className="size-8 text-muted-foreground" />
    )

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col items-center gap-1 rounded-lg border border-border bg-card p-2 shadow-sm transition-shadow hover:-translate-y-0.5 hover:shadow-md ${
        isDragging ? 'z-10 opacity-80' : ''
      }`}
    >
      <button
        type="button"
        className="flex w-full flex-col items-center gap-1"
        onClick={open}
      >
        {icon}
        <span className="line-clamp-2 text-center text-xs font-medium">
          {item.label}
        </span>
      </button>
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground"
        {...attributes}
        {...listeners}
        aria-label="拖拽排序"
      >
        <GripVertical className="size-4" />
      </button>
    </div>
  )
}

export function LinkGrid() {
  const links = useAppStore((s) => s.links)
  const setLinks = useAppStore((s) => s.setLinks)
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState('')
  const [url, setUrl] = useState('')
  const [emoji, setEmoji] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = links.findIndex((l) => l.id === active.id)
    const newIndex = links.findIndex((l) => l.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    setLinks(arrayMove(links, oldIndex, newIndex))
  }

  const addLink = () => {
    const u = url.trim()
    if (!u) return
    const item: QuickLink = {
      id: newId(),
      label: label.trim() || u,
      url: u.startsWith('http') ? u : `https://${u}`,
      iconEmoji: emoji.trim() || undefined,
    }
    setLinks([...links, item])
    setLabel('')
    setUrl('')
    setEmoji('')
    setOpen(false)
  }

  const onFile = (file: File | null) => {
    if (!file || !file.type.startsWith('image/')) return
    if (file.size > 500 * 1024) {
      alert('图片建议小于 500KB，以免影响性能。')
    }
    const reader = new FileReader()
    reader.onload = () => {
      const res = reader.result as string
      const m = res.match(/^data:([^;]+);base64,(.+)$/)
      if (!m) return
      const u = url.trim()
      if (!u) {
        alert('请先填写链接 URL')
        return
      }
      const item: QuickLink = {
        id: newId(),
        label: label.trim() || u,
        url: u.startsWith('http') ? u : `https://${u}`,
        iconMime: m[1],
        iconBase64: m[2],
      }
      setLinks([...links, item])
      setLabel('')
      setUrl('')
      setEmoji('')
      setOpen(false)
    }
    reader.readAsDataURL(file)
  }

  return (
    <Card className="h-[240px] shrink-0 border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3">
        <CardTitle className="text-base">快捷工具</CardTitle>
        <Button size="sm" type="button" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          添加
        </Button>
      </CardHeader>
      <CardContent className="h-[calc(240px-4rem)] overflow-hidden px-4 pb-3">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={links.map((l) => l.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-3 overflow-y-auto pr-1">
              {links.map((item) => (
                <SortableLink key={item.id} item={item} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
        {links.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            暂无快捷方式，点击「添加」
          </p>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加快捷方式</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <div className="grid gap-1">
              <Label>名称</Label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label>URL</Label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://"
              />
            </div>
            <div className="grid gap-1">
              <Label>Emoji（可选）</Label>
              <Input
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                placeholder="例如 📺"
              />
            </div>
            <div className="grid gap-1">
              <Label>或上传图标（Base64 存入数据，建议 &lt;500KB）</Label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="text-sm"
                onChange={(e) => onFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button type="button" onClick={addLink}>
              仅文字 / Emoji 添加
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
