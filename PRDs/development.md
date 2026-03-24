📘 Personal Workbench - 技术架构文档 (TDD)
1. 项目概述
项目名称: Personal Workbench
运行环境: Windows 10/11 (本地桌面应用)
核心原则:
100% 本地化: 无云端依赖，数据存储在 D:\Project\PersonalWorkbench。
成熟栈优先: 强制使用经过生产验证的开源库，禁止重复造轮子。
单进程数据流: Electron 主进程负责 IO，渲染进程负责 UI，通过 IPC 通信。
2. 技术栈选型 (Strict Stack Selection)
表格
领域	选型方案	理由 & 替代方案排除
应用框架	Electron (v30+)	唯一能稳定访问本地文件系统且生态成熟的方案。
(排除 Tauri: Rust 学习曲线高，Windows 兼容性配置稍繁琐)
构建工具	Vite + vite-plugin-electron	极速热更新，配置简单。
(排除 Webpack: 配置复杂，速度慢)
前端框架	React 18 + TypeScript	行业标准，类型安全。
(排除 Vue/Svelte: 生态组件丰富度略逊于 React)
UI 组件库	shadcn/ui (via CLI)	关键决策: 不再手搓组件。使用 `npx shadcn@latest init` 初始化，按需 `add` card、dialog、calendar、tabs 等。
(基于 Radix UI + Tailwind CSS)
样式引擎	Tailwind CSS	原子化 CSS，与 shadcn/ui 完美搭配。
图标库	lucide-react	shadcn/ui 默认图标，风格统一。
状态管理	Zustand	极简 API，无样板代码，适合本地应用状态。
(排除 Redux: 过于繁重)
本地数据库	Lowdb (v7+)	关键决策: 基于 JSON 文件的轻量级数据库。业务层**禁止**裸 `fs.readFile`/`writeFile` 读写应用数据；目录准备可用 **fs-extra** 等单点封装。
(排除 SQLite: 对于纯 JSON 需求略显重型; 排除手写裸 fs 持久化: 容易竞态与半写入损坏)
拖拽交互	@dnd-kit/core + @dnd-kit/sortable	现代化、无障碍、轻量级的拖拽库。
(排除 react-beautiful-dnd: 已停止维护)
日期处理	date-fns + react-day-picker	react-day-picker 是 shadcn/ui 日历的底层库，完美集成。
(排除 Moment.js: 已停止维护)
动画	framer-motion	声明式动画，用于列表排序、模态框弹出。
文件同步	chokidar	监听本地 JSON 文件变化，实现多实例或外部编辑后的热加载。
3. 系统架构设计
3.1 目录结构规划
text

编辑



PersonalWorkbench/
├── electron/
│   ├── main.ts          # 主进程入口 (IPC, Lowdb 初始化, 窗口创建)
│   ├── preload.ts       # 预加载脚本 (暴露安全 API)
│   └── db.ts            # 数据库逻辑 (Lowdb 适配器配置)
├── src/                 # React 渲染进程
│   ├── components/
│   │   ├── ui/          # shadcn/ui 组件 (自动生成的代码)
│   │   ├── features/    # 业务组件 (TodoList, Calendar, LinkGrid)
│   │   └── layout/      # 布局组件 (Header, Sidebar)
│   ├── hooks/           # 自定义 Hooks (useTodos, useCalendar)
│   ├── lib/             # 工具函数 (cn, utils)
│   ├── store/           # Zustand stores
│   ├── App.tsx
│   └── main.tsx
├── D_Project_PersonalWorkbench/ # (逻辑路径，实际在 D:\)
│   ├── todos.json
│   ├── calendar.json
│   ├── links.json
│   └── config.json
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
3.2 数据流架构 (Data Flow)
初始化:
Electron 启动 -> 检查 D:\Project\PersonalWorkbench -> 初始化 Lowdb (JSON 适配器)。
读取数据 -> 通过 IPC 发送给 React。
写操作:
用户交互 (React) -> 调用 Zustand Action -> 调用 window.electron.saveXXX(data)。
Electron 主进程接收 -> Lowdb 写入磁盘 (自动处理原子写操作，防止损坏)。
(可选) chokidar 监测到文件变化 -> 触发重新读取 -> 推送最新数据给 React (确保外部编辑同步)。
读操作:
仅在初始化或检测到文件变更时读取，平时内存读取 (Zustand)。
4. 关键模块实现策略
4.1 本地存储引擎 (Lowdb Implementation)
不要直接使用 fs.writeFile / writeFileSync 持久化业务 JSON。使用 **lowdb** 的 `JSONFilePreset`；每个 JSON 文件一个实例，与 PRD 的 `todos.json`、`calendar.json`、`links.json`、`config.json` 对齐。
优势: 异步读写与原子性更好，减少损坏风险；API 简洁。
路径配置: 数据根目录硬编码为 `D:\\Project\\PersonalWorkbench`，用 `path.join` 拼接文件名。
4.2 UI 组件策略 (Shadcn/UI)
指令: 在生成代码前，先运行 `npx shadcn@latest init`。
组件清单:
button, input, checkbox, badge, card, dialog, tabs, scroll-area, calendar, popover, dropdown-menu.
定制: 通过 tailwind.config.js 和 components.json 控制主题色，而非修改组件源码。
4.3 拖拽排序 (dnd-kit)
使用 SortableContext 和 useSortable hook。
仅在拖拽结束时 (onDragEnd) 触发一次数据保存，避免频繁 IO。
4.4 图片处理
用户上传图片 -> FileReader 转 Base64 -> 存入 JSON。
限制: 在代码中加入警告，建议用户上传小于 500KB 的图片，防止 JSON 文件过大影响 Lowdb 性能。
5. 给 Cursor 的终极执行指令 (Prompt)
请完整复制以下内容发送给 Cursor。这段指令包含了所有技术约束、库的选择以及具体的执行步骤。
markdown

编辑



# Role
你是一位资深的全栈架构师，专注于构建高性能、本地优先的 Electron 桌面应用。

# Project Goal
构建 "Personal Workbench"，一个运行在 Windows 10 上的本地桌面应用。
**核心约束**:
1. **数据路径**: 所有数据必须存储在 `D:\Project\PersonalWorkbench`。
2. **零云端**: 不使用任何网络 API，所有逻辑在本地。
3. **拒绝手搓**: 必须使用成熟的 npm 库和组件库，严禁手写基础 UI 组件或底层文件操作逻辑。

# Tech Stack (Mandatory)
- **Framework**: Electron + React 18 + TypeScript + Vite.
- **UI Library**: **shadcn/ui**. (必须先运行初始化命令，然后使用其组件).
- **Styling**: Tailwind CSS.
- **Database**: **lowdb** (with JSONFilePreset). 用于安全地读写 D 盘 JSON 文件。
- **State**: Zustand.
- **Drag & Drop**: @dnd-kit/core + @dnd-kit/sortable.
- **Date**: date-fns + react-day-picker (shadcn 日历底层).
- **Icons**: lucide-react.
- **Animation**: framer-motion.
- **File Watcher**: chokidar (用于监听本地文件变化).

# Implementation Steps

## Step 1: Project Initialization & Config
1. 指导我运行 `npm create vite@latest . -- --template react-ts`。
2. 指导我安装 Electron 及相关依赖 (`electron`, `vite-plugin-electron`, `concurrently`).
3. 指导我运行 `npx shadcn@latest init` 并配置 `darkMode: 'class'`。
4. 指导我安装业务依赖：`npm install lowdb fs-extra chokidar zustand @dnd-kit/core @dnd-kit/sortable date-fns react-day-picker lucide-react framer-motion clsx tailwind-merge`.
5. 添加 shadcn 组件：`npx shadcn@latest add button card dialog input checkbox badge tabs scroll-area calendar popover dropdown-menu`.

## Step 2: Electron Main Process (The Core)
创建 `electron/main.ts`（及可选 `electron/db.ts`）:
- 定义常量 `DATA_DIR = 'D:\\Project\\PersonalWorkbench'`.
- 使用 **fs-extra** `ensureDir` 确保目录存在（避免散落裸 fs 调用）。
- 初始化 **lowdb**（推荐四文件与 PRD 对齐）:
  ```typescript
  import path from 'path';
  import { JSONFilePreset } from 'lowdb/node';

  const DATA_DIR = 'D:\\Project\\PersonalWorkbench';
  const todosDb = await JSONFilePreset(path.join(DATA_DIR, 'todos.json'), []);
  const calendarDb = await JSONFilePreset(path.join(DATA_DIR, 'calendar.json'), []);
  const linksDb = await JSONFilePreset(path.join(DATA_DIR, 'links.json'), []);
  const configDb = await JSONFilePreset(path.join(DATA_DIR, 'config.json'), { theme: 'light' });
  ```
设置 IPC Handlers:
get-data: 聚合各 `*.data` 返回渲染进程。
set-data / 分域保存: 更新对应 Lowdb 并 `write()`，**禁止**用裸 fs 写 JSON。
open-folder: shell.openPath(DATA_DIR).
open-external: shell.openExternal(url).
集成 chokidar: 监听 D:/Project/PersonalWorkbench/*.json，文件变动时通过 webContents.send('file-changed', newData) 通知渲染进程。
Step 3: Preload Script
创建 electron/preload.ts:
使用 contextBridge 暴露安全的 API: ipcRenderer.invoke 和 ipcRenderer.on.
Step 4: React Renderer (Frontend)
Store (Zustand):
创建 useAppStore。
初始化时调用 window.electron.getData()。
监听 window.electron.onFileChanged 自动更新 Store。
Actions 调用 window.electron.setData()。
Layout:
使用 shadcn/ui 的 Card, Tabs, ScrollArea 构建三栏布局。
实现深色模式切换 (修改 html 类的 dark)。
Features:
TodoList: 使用 framer-motion 做列表动画，shadcn Checkbox/Badge。
Calendar: 封装 shadcn Calendar 组件，支持月/周/日视图切换 (使用 Tabs 或自定义逻辑)。
QuickLinks: 使用 @dnd-kit 实现网格拖拽排序。点击调用 window.electron.openExternal。
Image Upload: 输入框 type="file"，读取 Base64 后存入 Store。
Step 5: Build & Run Scripts
配置 package.json scripts:
"dev": "vite" (需配合 electron 插件自动启动)
"build": "tsc && vite build && electron-builder"
Critical Instructions for Code Generation
Do not write raw fs logic: Use lowdb for all data persistence.
Do not write UI components from scratch: Import from @/components/ui/... (shadcn).
Path Safety: Ensure all paths in main.ts use path.join or strictly hardcoded D:\\Project\\PersonalWorkbench with proper escaping.
Error Handling: Wrap file operations in try-catch blocks and show user-friendly alerts via IPC.
Action
请按照上述步骤，首先生成 package.json 依赖列表和安装命令，然后生成 electron/main.ts (重点展示 Lowdb 和 Chokidar 的实现)，接着生成 preload.ts 和核心的 React Store 代码。最后给出运行指南。
文本

编辑




---

## 6. 开发者的后续操作指南 (User Guide)

当 Cursor 生成代码后，你需要按以下顺序操作（因为 shadcn/ui 需要交互式初始化）：

1.  **创建项目文件夹**: 例如 `D:\Code\PersonalWorkbenchApp`。
2.  **初始化 Vite**:
    ```bash
    npm create vite@latest . -- --template react-ts
    ```
3.  **粘贴 Prompt**: 将上面的 Prompt 发送给 Cursor。
4.  **执行安装命令**: Cursor 会给出 `npm install ...` 的命令，运行它。
5.  **初始化 shadcn/ui** (关键步骤):
    ```bash
    npx shadcn@latest init
    # 选项推荐:
    # Style: Default
    # Base Color: Slate
    # CSS Variables: Yes
    # Dark Mode: Class
    ```
6.  **添加组件**:
    ```bash
    npx shadcn@latest add button card dialog input checkbox badge tabs scroll-area calendar popover dropdown-menu
    ```
7.  **运行开发服务器**:
    ```bash
    npm run dev
    ```
    *此时，Electron 窗口应该会自动弹出，并且你在界面上的操作会实时在 `D:\Project\PersonalWorkbench` 生成 JSON 文件。*