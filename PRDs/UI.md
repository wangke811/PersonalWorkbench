🎨 个人工作台 (Personal Workbench) - UI 设计文档 & 技术选型
1. 技术选型方案 (Tech Stack for Cursor)
为了确保开发效率、组件成熟度以及 Windows 桌面应用的原生体验，我们选择以下 “黄金组合”。请将此部分作为 Cursor 配置项目依赖的依据。
表格
模块	推荐库/框架	选择理由
核心框架	React 18 + TypeScript	生态最丰富，类型安全，适合复杂状态管理。
构建工具	Vite	极速启动，热更新快，Electron 支持完美。
桌面容器	Electron	唯一能完美访问 D:\ 盘文件系统的成熟方案。
UI 组件库	shadcn/ui (CLI 初始化，基于 Radix UI)	通过 `npx shadcn@latest init` 与 `add` 将组件生成到 `src/components/ui`。完全可定制，无障碍性好；**禁止**在项目里手搓一套「仿 shadcn」基础组件。
样式引擎	Tailwind CSS	原子化 CSS，快速布局，轻松实现深色模式 (dark:)。
图标库	Lucide React	shadcn/ui 默认图标，线条简洁，风格统一。
状态管理	Zustand	比 Redux 更简单，比 Context 性能更好，适合本地应用。
拖拽排序	dnd-kit	轻量、模块化、无障碍支持好的拖拽库，用于快捷工具排序。
日期处理	date-fns	轻量级日期函数库，配合 react-day-picker (shadcn 日历基础) 使用。
动画	framer-motion	为任务完成、视图切换添加丝滑的微动画。
💡 给 Cursor 的特别指令：
"请先完成 **shadcn/ui 官方 CLI** 初始化（`npx shadcn@latest init`，Dark Mode: `class`，Base color: Slate 等见团队约定），再按需 `npx shadcn@latest add` Card、Button、Input、Dialog、Calendar、Tabs、ScrollArea、Badge、Switch 等。业务代码一律 `import` from `@/components/ui`，不要手写替代组件。"
2. UI 设计规范 (Design System)
2.1 布局结构 (Layout)
采用 “神圣三栏”布局 (Holy Grail Layout 变体)，适应宽屏显示器：
顶部栏 (Header): 高度 60px。包含标题、全局操作（打开文件夹、设置）、深色模式切换。
主体区 (Main): 高度 calc(100vh - 60px - 240px)。分为左右两列。
左侧 (40%): 待办事项列表。
右侧 (60%): 日历视图。
底部区 (Footer/Drawer): 高度 240px。快捷工具网格。
2.2 配色方案 (Color Palette)
基于 Slate (蓝灰色) 作为中性色，强调色区分优先级。
表格
元素	浅色模式 (Light)	深色模式 (Dark)	用途
背景	bg-slate-50	bg-slate-950	应用主背景
卡片/面板	bg-white	bg-slate-900	内容区域背景
边框	border-slate-200	border-slate-800	分割线
文本主色	text-slate-900	text-slate-50	标题、正文
文本次色	text-slate-500	text-slate-400	提示、时间
高优先级	bg-red-100 text-red-700	bg-red-900/30 text-red-400	紧急任务标记
中优先级	bg-amber-100 text-amber-700	bg-amber-900/30 text-amber-400	普通任务标记
低优先级	bg-blue-100 text-blue-700	bg-blue-900/30 text-blue-400	次要任务标记
日历事件	bg-indigo-100 border-indigo-300	bg-indigo-900/40 border-indigo-700	工作类事件
2.3 字体与排版
字体: 系统默认无衬线字体 (font-sans)，确保 Windows 下显示清晰 (Segoe UI)。
字号:
标题: text-xl (20px) 粗体
子标题: text-sm (14px) 半粗
正文: text-base (16px)
辅助: text-xs (12px)
2.4 交互细节
悬停 (Hover): 所有可点击卡片在悬停时轻微上浮 (translate-y-[-2px]) 并加深阴影。
点击 (Active): 按钮点击时有缩放效果 (scale-95)。
完成动画: 勾选任务时，文字变灰并添加删除线，整行轻微向左滑动淡出。
深色模式切换: 平滑过渡 (transition-colors duration-300)。
3. 页面草图 (Markdown ASCII Art)
这是一个可视化的布局演示，展示了各组件的位置和关系。
markdown

编辑



┌───────────────────────────────────────────────────────────────────────────────┐
│  [📂] Personal Workbench                      [🌙 Dark Mode] [📂 Open Data]   │
│  (Header: Fixed Height 60px, Border Bottom)                                   │
├───────────────────────────────┬───────────────────────────────────────────────┤
│                               │                                               │
│  📝 待办事项 (To-Do List)     │  📅 日历 (Calendar)                           │
│  ┌─────────────────────────┐  │  ┌─────────────────────────────────────────┐  │
│  │ [+] 新增任务...         │  │  │  <  2026 年 3 月  >      [月] [周] [日] │  │
│  ├─────────────────────────┤  │  ├─────┬─────┬─────┬─────┬─────┬─────┬─────┤  │
│  │ 🔴 [x] 提交设计稿       │  │  │  Mon  Tue  Wed  Thu  Fri  Sat  Sun  │  │
│  │    ⏳ 剩 2h 30m          │  │  ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤  │
│  │    ↳ [x] 导出 PNG        │  │  │  1  │  2  │  3  │  4  │  5  │  6  │  7  │  │
│  │    ↳ [ ] 上传客户        │  │  │     │     │     │  ●  │     │     │     │  │
│  ├─────────────────────────┤  │  │     │     │     │ Meeting│    │     │     │  │
│  │ 🟡 [ ] 周报撰写         │  │  ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤  │
│  │    ⏳ 明天 10:00         │  │  │  8  │  9  │ 10  │ 11  │ 12  │ 13  │ 14  │  │
│  ├─────────────────────────┤  │  │  ●  │     │     │     │     │     │     │  │
│  │ 🔵 [ ] 购买咖啡         │  │  │ Design│     │     │     │     │     │     │  │
│  │    (无截止)             │  │  │ Review│     │     │     │     │     │     │  │
│  │                         │  │  ├─────┴─────┴─────┴─────┴─────┴─────┴─────┤  │
│  │ (Scrollable Area)       │  │  (Selected Day Details Panel)               │  │
│  │                         │  │  📅 3月4日 周四                             │  │
│  │                         │  │  • 14:00 团队会议 (工作)                    │  │
│  │                         │  │  • 18:00 健身 (生活)                        │  │
│  └─────────────────────────┘  │  └─────────────────────────────────────────┘  │
│  (Width: 40%, Padding 1rem)   │  (Width: 60%, Padding 1rem)                   │
├───────────────────────────────┴───────────────────────────────────────────────┤
│                                                                               │
│  🚀 快捷工具 (Quick Links) - Drag to Reorder                                  │
│  ┌───────────┬───────────┬───────────┬───────────┬───────────┬───────────┐    │
│  │  [🎨]     │  [📝]     │  [💻]     │  [➕]     │  [📺]     │  [📧]     │    │
│  │  Figma    │  Notion   │  GitHub   │  添加     │  YouTube  │  Gmail    │    │
│  │ (Custom)  │ (Custom)  │ (Custom)  │  New     │ (Emoji)   │ (Emoji)   │    │
│  └───────────┴───────────┴───────────┴───────────┴───────────┴───────────┘    │
│  ┌───────────┬───────────┬───────────┬───────────┬───────────┬───────────┐    │
│  │  [🎵]     │  [🗺️]     │  [➕]     │  [➕]     │  [➕]     │  [➕]     │    │
│  │  Spotify  │  Maps     │  添加     │  添加     │  添加     │  添加     │    │
│  └───────────┴───────────┴───────────┴───────────┴───────────┴───────────┘    │
│  (Height: 240px, Grid Layout, Gap 1rem, Overflow Hidden)                      │
└───────────────────────────────────────────────────────────────────────────────┘
4. 给 Cursor 的完整执行指令 (Copy & Paste)
请将以下内容一次性发送给 Cursor。它包含了技术栈、UI 规范、组件要求和具体的代码生成步骤。
markdown

编辑



# Role
你是一位精通 Electron, React, Tailwind CSS 和 UI 设计的资深前端专家。
你的任务是构建一个名为 "Personal Workbench" 的 Windows 桌面应用。

# Project Context
- **OS**: Windows 10
- **Data Storage**: Hardcoded to `D:\Project\PersonalWorkbench` (JSON files).
- **Design Style**: Modern, Clean, Minimalist (similar to shadcn/ui).
- **Dark Mode**: Fully supported.

# Tech Stack Requirements
1. **Core**: React 18, TypeScript, Vite, Electron.
2. **UI Library**: **shadcn/ui** via official CLI (`npx shadcn@latest init` then `add`). **Do not** hand-roll shadcn-like primitives in `src/components/ui`.
   - Required Components (add via CLI): Card, Button, Input, Dialog, Calendar, Tabs, ScrollArea, Badge, Switch (extend list as needed).
3. **Styling**: Tailwind CSS. Configure `darkMode: 'class'` (aligned with shadcn init).
4. **Persistence**: **lowdb** (`JSONFilePreset`) in the main process for JSON under `D:\Project\PersonalWorkbench` — **no** raw `fs` read/write for app data.
5. **Icons**: `lucide-react`.
6. **State**: `zustand`.
7. **Drag & Drop**: `@dnd-kit/core` and `@dnd-kit/sortable` for the Quick Links grid.
8. **Date**: `date-fns` and `react-day-picker` (shadcn Calendar builds on this).
9. **Animation**: `framer-motion` (for list items and modal transitions).
10. **Optional**: `chokidar` to watch JSON files for external edits.

# UI Design Specifications
- **Layout**:
  - **Header**: Fixed height (60px), flex row, title left, actions (Theme Toggle, Open Folder) right.
  - **Main Content**: Flex row. Left (40% width) = Todo List. Right (60% width) = Calendar.
  - **Footer**: Fixed height (240px), Grid layout for Quick Links.
- **Colors**:
  - Background: `bg-slate-50` (Light) / `bg-slate-950` (Dark).
  - Cards: `bg-white` (Light) / `bg-slate-900` (Dark).
  - Priorities: High=Red, Medium=Amber, Low=Blue (use subtle background tints).
- **Interactions**:
  - Hover effects on cards (slight lift + shadow).
  - Smooth transitions for theme switching.
  - Drag handle visible on Quick Links.

# File Structure & Implementation Steps

Please generate the code in the following order:

## Step 1: Configuration & Main Process
1. `package.json`: Include all dependencies (electron, vite, tailwind, **lowdb**, **fs-extra**, lucide, zustand, dnd-kit, date-fns, framer-motion, optional **chokidar**).
2. `electron/main.ts` (+ `electron/db.ts` if split): 
   - Set `DATA_ROOT_DIR = 'D:\\Project\\PersonalWorkbench'`.
   - Ensure directory with **fs-extra**; init **Lowdb** `JSONFilePreset` per `todos.json`, `calendar.json`, `links.json`, `config.json`. **No** raw `fs.writeFile` for app payloads.
   - Setup IPC handlers (`get-data` / `set-data` or domain-specific saves, `open-folder`, `open-external`). Optional: chokidar → notify renderer on file change.
3. `electron/preload.ts`: Expose secure APIs.
4. `tailwind.config.js` / `components.json`: From **shadcn init**; `darkMode: 'class'`.

## Step 2: UI Components (shadcn/ui)
Run `npx shadcn@latest add ...` so that `src/components/ui/` contains the generated components. Do not duplicate them by hand.

## Step 3: State Management
- `src/store/useAppStore.ts`: 
  - Define Zustand store for todos, events, links, theme.
  - Actions should trigger IPC calls to save data to D:\ drive.
  - Include debouncing for save actions.

## Step 4: Feature Components
1. `src/components/features/todos/TodoList.tsx`: 
   - Render list with `framer-motion` layout animations.
   - Support subtasks, priority badges, countdown timer.
2. `src/components/features/calendar/CalendarView.tsx`:
   - Tabs for Month/Week/Day.
   - Display events on the calendar grid.
3. `src/components/features/links/LinkGrid.tsx`:
   - Grid layout.
   - Implement `dnd-kit` for sorting.
   - Support image upload (convert to Base64) and Emoji picker.
   - Click opens external browser.

## Step 5: Main Layout
- `src/App.tsx`: 
  - Assemble Header, Main (Todo + Calendar), Footer (Links).
  - Handle Theme context (apply 'dark' class to html tag).

# Specific Constraints
- **Path Handling**: Ensure all paths in `main.ts` use `path.join` and strictly target `D:\Project\PersonalWorkbench`. Create the folder if missing.
- **Images**: When uploading an icon, convert to Base64 in the renderer before sending to main process.
- **Error Handling**: If D: drive is unavailable, show a user-friendly error dialog.

# Action
After shadcn **init/add**, generate `package.json`, `electron/main.ts` (Lowdb + IPC + optional chokidar), then feature components that **import** from `@/components/ui`.