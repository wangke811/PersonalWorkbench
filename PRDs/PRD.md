📄 个人工作台 (Personal Workbench) - Windows 本地文件版 PRD (最终定稿)
1. 项目概述
项目名称: Personal Workbench (Win10 Local-First Edition)
运行平台: Windows 10 (开发及运行环境)
核心架构: Electron (主进程) + React (渲染进程) + TypeScript
数据存储策略: 绝对路径固定存储。所有数据落盘于 D:\Project\PersonalWorkbench 目录下的 JSON 文件；**持久化必须通过 Lowdb（JSONFilePreset 等）完成，禁止在业务代码中使用裸 fs.readFile / fs.writeFile 读写这些 JSON**（目录创建等可借助 fs-extra 等封装库，且应集中在一处）。
核心价值:
数据可见可控: 用户可直接在 D 盘看到并编辑数据文件。
开发便捷: 开发者可直接在资源管理器中监控文件变化，便于调试。
零云端: 完全离线，无网络依赖。
2. 技术架构与路径规范
2.1 核心技术栈
表格
模块	技术选型	说明
框架	Electron 30+	桌面应用容器，调用 Node.js API
前端	React 18 + Vite	高性能 UI 渲染
语言	TypeScript	类型安全，减少运行时错误
样式	Tailwind CSS	快速构建深色/浅色模式
状态管理	Zustand	轻量级全局状态
持久化	Lowdb (v7+, JSONFilePreset)	基于 JSON 文件的安全读写，避免裸 fs 竞态与损坏
目录与路径	Node.js path + fs-extra（推荐）	仅用于确保数据根目录存在；JSON 内容读写走 Lowdb
UI 组件	shadcn/ui (CLI 初始化)	基于 Radix + Tailwind，禁止手搓基础组件
图标库	Lucide-react	现代化 SVG 图标
文件同步 (可选)	chokidar	监听 JSON 变更，便于外部编辑后热同步
2.2 关键路径配置 (Windows 专用)
开发/运行根目录: D:\Project\PersonalWorkbench
数据文件结构:
text

编辑



D:\Project\PersonalWorkbench\
├── todos.json          # 待办事项数据
├── calendar.json       # 日程事件数据
├── links.json          # 快捷工具配置 (含 Base64 图标)
├── config.json         # 应用配置 (主题、窗口状态)
└── backups\            # (可选) 自动备份文件夹
路径处理规范:
代码中必须使用 Node.js path 模块拼接路径，兼容 Windows 反斜杠 \。
硬编码路径策略: 鉴于需求明确，主进程将直接指定 D:\\Project\\PersonalWorkbench 为数据根目录。
容错机制: 若该目录不存在，应用启动时自动创建该文件夹；各 JSON 由 **Lowdb** 首次连接时创建并写入与 PRD 一致的空结构（`[]` / `{}`）。
3. 功能模块详解
3.1 数据持久化引擎 (核心)
初始化逻辑:
应用启动 (main.ts)。
使用 path 定位 `D:\Project\PersonalWorkbench`；若目录不存在，使用 **fs-extra** `ensureDir`（或等价封装）创建，**禁止**在此处手写多段裸 `fs.mkdir`/`writeFile` 散落各处。
为 `todos.json`、`calendar.json`、`links.json`、`config.json` 分别初始化 **Lowdb** `JSONFilePreset`（或经 `electron/db.ts` 统一封装），首次启动写入与 PRD 一致的空结构（`[]` / `{}`）。
通过 IPC 将聚合后的数据发给渲染进程。
实时保存逻辑:
监听渲染进程的保存请求（或 Zustand action 触发的 IPC）。
由主进程调用 **Lowdb** 的更新与写入 API 落盘；**禁止**用裸 `fs.writeFile` 替代 Lowdb 写入业务数据。
防抖 (Debounce): 渲染层或 IPC 层对高频操作（如输入中）保留约 **500ms** 延迟再触发持久化，减少 IO。
错误处理:
若写入失败（如文件被占用），捕获异常并在控制台报错，同时在前端提示“保存失败”。
可选: 使用 **chokidar** 监听数据目录下 JSON 变更，外部编辑后通知渲染进程重新加载。
3.2 待办事项 (To-Do List)
功能: 增删改查、优先级标记 (高/中/低)、子任务嵌套、截止时间倒计时。
数据同步: 任何变动立即触发 SAVE_DATA -> 更新 D:\...\todos.json。
视觉: 高优先级红色标记，过期任务显示“已过期”。
3.3 日历视图 (Calendar)
视图: 支持 月 / 周 / 日 三种视图切换。
交互: 点击日期/时间段弹窗新建/编辑事件。
颜色编码: 工作 (蓝)、生活 (绿)、学习 (橙)。
数据同步: 更新 D:\...\calendar.json。
3.4 快捷工具 (Quick Links)
布局: 网格状 (3x4 或自适应)，支持拖拽排序。
图标: 支持 Emoji 或 本地图片上传 (转为 Base64 存入 JSON)。
注意: 由于数据在本地文件，Base64 大小限制极宽，可存高清图标。
跳转: 点击调用 shell.openExternal(url) 在默认浏览器新标签页打开。
数据同步: 更新 D:\...\links.json。
3.5 系统与设置
深色模式: 切换 Tailwind dark 类，状态存入 config.json。
打开数据目录: 按钮点击 -> 调用 shell.openPath('D:\\Project\\PersonalWorkbench') 直接打开资源管理器。
数据备份: 提供“导出备份”功能，将当前 D 盘数据文件夹复制一份到用户选择的其他位置。
4. 界面布局 (UI Wireframe)
文本

编辑



┌─────────────────────────────────────────────────────────────┐
│  [Logo] Personal Workbench           [🌙/☀️] [📂打开目录] [⚙️] │
├───────────────────────────────┬─────────────────────────────┤
│  📝 待办事项 (Todo List)      │  📅 日历 (Calendar)         │
│  [输入框 + 添加]              │  [< 2026 年 3 月 >]         │
│  [x] 高优先级任务 (剩 2h) 🔴  │  一   二   三   四   五...  │
│  [ ] 普通任务                 │  [1]  [2]  [3]  [4]  [5]... │
│    ↳ [x] 子任务 1             │  事件色块显示在日期格内     │
│    ↳ [ ] 子任务 2             │  [月] [周] [日] 切换按钮    │
│                               │                             │
│  (滚动列表...)                │  (点击日期弹出事件详情)     │
├───────────────────────────────┴─────────────────────────────┤
│  🚀 快捷工具 (Quick Links)                                  │
│  [🎨 Figma] [📝 Notion] [💻 GitHub] [➕ 添加]               │
│  [📺 YouTube] [📧 Gmail ] [🎵 Spotify] [➕ 添加]             │
│  (支持拖拽排序，点击图片上传)                                │
└─────────────────────────────────────────────────────────────┘
5. 给 Cursor 的终极开发指令 (Prompt)
请完整复制以下内容发送给 Cursor。这段指令已经针对 Windows 10 和 D 盘固定路径 做了深度优化。
markdown

编辑



# Role
你是一位精通 Electron 和 React 的资深 Windows 桌面应用开发工程师。

# Project Goal
构建一个名为 "Personal Workbench" 的 Windows 桌面应用。
**核心约束**: 
1. 开发环境为 **Windows 10**。
2. **数据必须强制存储**在本地固定路径：`D:\Project\PersonalWorkbench`。
3. 不要使用浏览器的 IndexedDB 或 LocalStorage 存业务数据；**必须使用 Lowdb（JSONFilePreset）读写** `D:\Project\PersonalWorkbench` 下的 JSON。**禁止**在业务路径上使用裸 `fs` 读写这些 JSON 文件。

# Tech Stack
- **Main Process**: Electron (TypeScript)
- **Renderer Process**: React 18 + Vite + TypeScript
- **UI**: **shadcn/ui**（先 `npx shadcn@latest init`，再 `add` 所需组件；业务代码从 `@/components/ui` 引用，**禁止**手搓 Button/Dialog 等基础组件）
- **Styling**: Tailwind CSS (darkMode: 'class')
- **Persistence**: **lowdb** (v7+), 可选 **chokidar** 监听文件变更
- **State**: Zustand
- **IPC**: Electron IPC (secure context bridge)
- **Utilities**: `path`, **fs-extra**（目录确保）, `shell`；数据读写走 Lowdb，不用裸 fs 写 JSON

# Critical Implementation Details

## 1. File Path Configuration (Windows Specific)
在 `electron/main.ts` 中，定义常量数据路径：
```typescript
import path from 'path';

// 强制指定数据根目录为 D:\Project\PersonalWorkbench
const DATA_ROOT_DIR = 'D:\\Project\\PersonalWorkbench';

// 数据文件路径（供 Lowdb JSONFilePreset 使用）
const FILES = {
  todos: path.join(DATA_ROOT_DIR, 'todos.json'),
  calendar: path.join(DATA_ROOT_DIR, 'calendar.json'),
  links: path.join(DATA_ROOT_DIR, 'links.json'),
  config: path.join(DATA_ROOT_DIR, 'config.json'),
};
初始化逻辑: 应用启动时 (app.whenReady())，使用 **fs-extra** `ensureDir(DATA_ROOT_DIR)` 确保目录存在；为每个 JSON 文件初始化 **Lowdb** `JSONFilePreset`，缺省结构为 `[]` 或 `{}`。**禁止**用裸 `fs.writeFile` 初始化业务 JSON。
2. IPC Handlers (main.ts)
实现以下 IPC 处理器（命名可微调，语义一致即可）：
get-data / read-all-data: 从各 Lowdb 实例读取并聚合返回渲染进程。
set-data 或分域 save-*: 接收数据，经 **Lowdb** 写入对应文件（可合并更新 + `db.write()`）。
open-data-folder: 调用 shell.openPath(DATA_ROOT_DIR) 在资源管理器中打开 D 盘数据目录。
open-external-link: 调用 shell.openExternal(url) 在默认浏览器打开链接。
可选: 集成 **chokidar**，文件变更时 `webContents.send` 通知前端刷新。
3. Renderer Process (React)
Store (Zustand):
初始化时调用 window.electronAPI.readAllData() 加载数据。
任何状态变更 (action) 完成后，自动调用对应的 window.electronAPI.saveXXX(data)。
实现简单的防抖 (debounce) 保存机制，避免高频写入。
Components:
TodoList: 展示任务，支持子任务、优先级颜色、倒计时 (useEffect setInterval)。
Calendar: 支持月/周/日视图切换。
LinkGrid: 展示快捷方式，支持拖拽排序 (dnd-kit)，支持上传图片转 Base64。
Header: 包含深色模式切换按钮、"打开数据目录" 按钮。
Dark Mode: 读取 config.json 中的主题设置，动态切换 document.documentElement.classList。
4. Security & Preload
在 preload.ts 中仅暴露必要的 API (contextBridge.exposeInWorld)。
严禁在渲染进程直接使用 require('fs')。
File Structure to Generate
package.json: 包含 electron, vite, concurrently, wait-on 等依赖。
Scripts: "dev": "concurrently \"vite\" \"wait-on http://localhost:5173 && electron .\""
electron/main.ts: 核心主进程，包含路径逻辑和 IPC。
electron/preload.ts: 安全桥接。
src/store/useStore.ts: 状态管理。
src/App.tsx: 主布局。
src/components/features/...: 业务组件（引用 shadcn 组件，不自造基础 UI）。
tailwind.config.js / components.json: shadcn 与 darkMode。
vite.config.ts: 配置 Electron 插件。
Action Plan
请分步生成代码：
1. 依赖与脚手架：`package.json`；先完成 **shadcn/ui** `init` 与 `add`（见下文 §6），再实现 electron/main.ts（**Lowdb + 可选 chokidar**，D 盘路径与 `electron/db.ts` 封装）。
2. preload.ts 与 src/store（Zustand + 防抖保存 IPC）。
3. 主要功能组件（Todo / Calendar / LinkGrid），**import** `@/components/ui/*`。
4. Windows 10 上 `npm install` 与 `npm run dev` 步骤。
开始编写代码！
文本

编辑




---

## 6. 开发与运行指南 (Windows 10)

### 6.1 前置准备
1.  确保已安装 **Node.js** (建议 v18 或 v20 LTS)。
2.  确保 **D 盘** 有写入权限。
3.  创建一个空文件夹用于存放项目代码（例如 `D:\Code\PersonalWorkbenchApp`），**注意**: 代码文件夹和数据文件夹是分开的。
    - 代码在: `D:\Code\PersonalWorkbenchApp`
    - 数据会自动生成在: `D:\Project\PersonalWorkbench`

### 6.2 执行步骤
1.  **打开 Cursor**，新建一个终端，进入你的代码文件夹（可与数据目录不同，见 §6.1）。
2.  按 `development.md` 或本仓库推荐顺序：**初始化 Vite → 安装 Electron 与 lowdb、fs-extra、chokidar 等 → 运行 `npx shadcn@latest init`（Dark Mode: Class）→ `npx shadcn@latest add` 所需组件**。
3.  **发送 Prompt**: 将上面的“给 Cursor 的终极开发指令”发送给 Cursor，生成/补全业务代码。
4.  **安装依赖**（若尚未执行）:
    ```bash
    npm install
    ```
5.  **启动开发**:
    ```bash
    npm run dev
    ```
    *通常由 `concurrently` 或 vite-plugin-electron 同时拉起 Vite 与 Electron 窗口。*

### 6.3 验证数据
- 当你在应用中添加一个待办事项后。
- 打开 **资源管理器**，进入 `D:\Project\PersonalWorkbench`。
- 打开 `todos.json`，你应该能立刻看到刚刚添加的数据（由 **Lowdb** 写入）。
- 若启用了 **chokidar**，可尝试手动修改 JSON 并保存，界面应能同步或提示刷新；否则可重启应用验证。