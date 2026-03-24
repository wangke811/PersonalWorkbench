---
name: Personal Workbench 0-1
overview: 基于 [PRD.md](d:/Project/PersonalWorkbench/PRDs/PRD.md)、[UI.md](d:/Project/PersonalWorkbench/PRDs/UI.md)、[development.md](d:/Project/PersonalWorkbench/PRDs/development.md) 的分阶段实施路线；**第一版以开发稳定性为最高优先级**：数据在 D:\\Project\\PersonalWorkbench、Lowdb、shadcn CLI、单实例运行、日历无 RRULE；Windows 安装包后置。
todos:
  - id: env-skeleton
    content: 阶段 0：Node/Vite/React-TS 骨架与仓库初始化
    status: completed
  - id: electron-vite
    content: 阶段 1：Electron + vite 插件 + preload + 单实例锁（requestSingleInstanceLock）
    status: completed
  - id: lowdb-ipc
    content: 阶段 2：Lowdb 四文件 + fs-extra + IPC 契约
    status: completed
  - id: chokidar
    content: 阶段 3：chokidar 外部编辑同步与合并策略（非多实例）
    status: completed
  - id: shadcn-layout
    content: 阶段 4：shadcn init/add + 三栏布局 + 主题骨架
    status: completed
  - id: zustand-debounce
    content: 阶段 5：Zustand + 防抖保存 + config 主题
    status: completed
  - id: feature-todo
    content: 阶段 6：待办全功能与样式
    status: completed
  - id: feature-calendar
    content: 阶段 7：日历月/周/日 + V1 事件模型（无重复规则）
    status: completed
  - id: feature-links
    content: 阶段 8：快捷链接 dnd-kit + Base64
    status: completed
  - id: polish-system
    content: 阶段 9：打开目录、错误提示、导出备份
    status: completed
  - id: packaging
    content: 阶段 10（后置）：electron-builder 与 Windows 安装包（第一版不交付）
    status: completed
isProject: false
---

# Personal Workbench 从 0 到 1 开发计划

## 已决策略（稳定性优先）

以下原「待对齐」项已按 **开发稳定性第一** 自行拍板，并贯穿后续阶段：

1. **安装包（阶段 10）**
  - **第一版目标**：`npm run dev` / 本地可稳定运行即可，**不将 Windows 安装包纳入第一版交付**。  
  - **理由**：electron-builder、签名、升级通道会显著增加变量与排错面；核心功能与数据路径稳定后再做打包更稳。  
  - **阶段 10** 保留为**后置里程碑**（需要时再开）。
2. **多实例与同步**
  - **不追求**「多开两个 Electron 窗口且状态严格一致」（需复杂合并与冲突解决，稳定性差）。  
  - **采用**：Electron `**app.requestSingleInstanceLock()`**：第二实例启动时直接退出或把焦点切回已有窗口。  
  - **chokidar** 仍用于 **资源管理器 / 外部编辑器** 改 JSON 后的刷新，与单实例不矛盾。
3. **日历数据模型（V1）**
  - **必须**：`id`、**标题**、**分类/配色**（对应 PRD 工作/生活/学习）、**时间维度**——支持 **全天**（`allDay` + `date`）或 **有起止时刻**（`start` / `end` ISO 字符串，同日或跨日均可）。  
  - **不包含**：**重复规则（RRULE）**、复杂例外；第一版不引入 `rrule` 等依赖。若产品后续要「每周例会」，再开 V2 扩展字段与迁移。  
  - **对照文档**：[PRD.md §3.3](d:/Project/PersonalWorkbench/PRDs/PRD.md) 视图与配色仍全部覆盖；重复属范围外显式删减。

---

## 前置约定（全程适用）

- **数据根目录**：`D:\Project\PersonalWorkbench`（仅数据；**代码仓库可放在任意目录**，与 PRD §6.1 一致）。
- **硬约束**：业务 JSON 经 **Lowdb**；目录准备用 **fs-extra** 集中处理；UI 经 **shadcn CLI**，业务只引用 `@/components/ui`。
- **文档地图**：功能与验收以 [PRD.md](d:/Project/PersonalWorkbench/PRDs/PRD.md) 为准；布局与视觉以 [UI.md](d:/Project/PersonalWorkbench/PRDs/UI.md) 为准；架构与数据流以 [development.md](d:/Project/PersonalWorkbench/PRDs/development.md) 为准。

```mermaid
flowchart LR
  subgraph renderer [Renderer]
    React[React_Zustand]
  end
  subgraph main [Main]
    IPC[IPC_preload]
    SingleInst[SingleInstanceLock]
    Lowdb[Lowdb_JSONFilePreset]
    Watcher[chokidar]
  end
  Disk["D_Project_PersonalWorkbench_JSON"]
  SingleInst --> main
  React -->|invoke_save_get| IPC
  IPC --> Lowdb
  Lowdb --> Disk
  Watcher -->|file_changed_external| IPC
```



---

## 阶段 0：环境与仓库骨架

**目标**：Node 18/20、可写入 D 盘；建立 Vite + React + TS 项目根目录。

**本阶段完成后请对照**：[PRD.md §6 开发与运行指南（前置准备）](d:/Project/PersonalWorkbench/PRDs/PRD.md)；[development.md §6 开发者的后续操作指南（步骤 1–2）](d:/Project/PersonalWorkbench/PRDs/development.md)。

**产出**：`package.json`、`tsconfig`、`src/main.tsx`、`index.html` 等最小可运行前端（尚未接 Electron 亦可，视你采用的集成顺序而定）。

---

## 阶段 1：Electron 主进程 + Vite 联调 + 单实例

**目标**：`electron/main.ts` 创建 `BrowserWindow`，`vite-plugin-electron`（或等价方案）实现 `npm run dev` 同时起 Vite 与 Electron；`electron/preload.ts` 用 `contextBridge` 暴露占位 API。

**单实例（本阶段纳入）**：在 `app.ready` 前调用 `requestSingleInstanceLock()`；若未拿到锁则 `app.quit()`（或 `second-instance` 时聚焦主窗口）。避免双进程同时写 Lowdb。

**本阶段完成后请对照**：[PRD.md §2.1 技术栈 / §5 Prompt 中 Security 与 Preload](d:/Project/PersonalWorkbench/PRDs/PRD.md)；[development.md §3.2 数据流、§5 Step 3 Preload](d:/Project/PersonalWorkbench/PRDs/development.md)。

**产出**：空白窗口能打开；preload 类型定义占位（如 `window.electron`）。

---

## 阶段 2：数据层（Lowdb + 路径 + IPC 契约）

**目标**：在 `electron/db.ts`（或等价模块）内：`DATA_DIR = D:\Project\PersonalWorkbench`，`fs-extra.ensureDir`；四个 `JSONFilePreset`：`todos.json`、`calendar.json`、`links.json`、`config.json`，默认值与 PRD 文件树一致（数组/对象）。

**IPC 建议**（可与文档 Prompt 命名对齐）：`get-data`（聚合四库）、按域 `set-todos` / `set-calendar` / `set-links` / `set-config` 或统一 `set-data`（合并后 `write()`）；`open-folder`、`open-external`。

**本阶段完成后请对照**：[PRD.md §2.2 路径、§3.1 持久化引擎](d:/Project/PersonalWorkbench/PRDs/PRD.md)；[development.md §4.1、§3.2](d:/Project/PersonalWorkbench/PRDs/development.md)。

**验收**：启动后 D 盘目录与四个 JSON 出现；**无**业务路径上的裸 `fs` 读写 JSON。

---

## 阶段 3：chokidar 与外部编辑同步

**目标**：监听 `DATA_DIR` 下 `*.json`，变更时 `webContents.send('file-changed', payload)`；preload 暴露 `onFileChanged`；Zustand 合并或全量替换，避免与本地防抖保存打架（需简单策略：时间戳 / 防抖合并）。

**说明**：与 **单实例** 配合——仅处理「外部工具改文件」，不处理「第二个 Electron 进程」（已被禁止）。

**本阶段完成后请对照**：[PRD.md §3.1 末尾 chokidar](d:/Project/PersonalWorkbench/PRDs/PRD.md)；[development.md §3.2、§2 文件同步 chokidar](d:/Project/PersonalWorkbench/PRDs/development.md)。

---

## 阶段 4：shadcn/ui + Tailwind 与全局布局

**目标**：`npx shadcn@latest init`（Dark Mode: `class`，Base: Slate 与 [UI.md](d:/Project/PersonalWorkbench/PRDs/UI.md) 一致）；按需 `add`：[development.md §4.2 组件清单](d:/Project/PersonalWorkbench/PRDs/development.md)。

**布局**：Header 60px；Main `calc(100vh - 60px - 240px)`，左 40% Todo / 右 60% Calendar；底部 240px Quick Links——见 [UI.md §2.1](d:/Project/PersonalWorkbench/PRDs/UI.md)。

**本阶段完成后请对照**：[UI.md §2 设计规范（配色 §2.2、字体 §2.3、交互 §2.4）](d:/Project/PersonalWorkbench/PRDs/UI.md)；[PRD.md §4 线框图](d:/Project/PersonalWorkbench/PRDs/PRD.md)。

**产出**：静态壳子 + 主题切换骨架（`dark` class 与 `config` 联动留到下一阶段）。

---

## 阶段 5：Zustand 与持久化联动（含防抖）

**目标**：`useAppStore`：启动 `get-data` 灌入；各 action 更新内存并 **debounce ~500ms** 调 IPC 保存（与 [PRD.md §3.1](d:/Project/PersonalWorkbench/PRDs/PRD.md) 一致）；`config.theme` 驱动 `document.documentElement.classList`。

**本阶段完成后请对照**：[PRD.md §3.5 深色模式 / 打开目录](d:/Project/PersonalWorkbench/PRDs/PRD.md)；[development.md §4.3 dnd-kit 仅拖拽结束保存（快捷区后续阶段沿用）](d:/Project/PersonalWorkbench/PRDs/development.md)。

---

## 阶段 6：待办模块（Todo）

**目标**：实现 [PRD.md §3.2](d:/Project/PersonalWorkbench/PRDs/PRD.md)：增删改查、优先级、子任务、截止与倒计时、过期提示；列表可用 `framer-motion`（[UI.md §1](d:/Project/PersonalWorkbench/PRDs/UI.md)）；样式符合 [UI.md §2.2 优先级色](d:/Project/PersonalWorkbench/PRDs/UI.md)。

**数据模型**：在实现前在代码或注释中固定 Todo/Subtask 的 TS 类型，并与 `todos.json` 结构一致。

---

## 阶段 7：日历模块（Calendar）

**目标**：实现 [PRD.md §3.3](d:/Project/PersonalWorkbench/PRDs/PRD.md)：月/周/日切换；点击日期/时段弹窗新建编辑；事件类型配色（工作/生活/学习）；数据写入 `calendar.json`。

**V1 事件模型（已决）**：每条事件至少包含 `id`、`title`、分类字段（映射上述配色）、以及 **(a)** 全天：`allDay: true` + `date`（YYYY-MM-DD），或 **(b)** 定时：`allDay: false` + `start` / `end`（ISO 8601）。**无** `rrule` / 重复字段。

**本阶段完成后请对照**：[UI.md 页面草图 §3](d:/Project/PersonalWorkbench/PRDs/UI.md)；[development.md §4.2 calendar 相关组件](d:/Project/PersonalWorkbench/PRDs/development.md)。

---

## 阶段 8：快捷工具（Quick Links）

**目标**：实现 [PRD.md §3.4](d:/Project/PersonalWorkbench/PRDs/PRD.md)：网格、`@dnd-kit` 排序（**仅在 `onDragEnd` 保存一次**，见 [development.md §4.3](d:/Project/PersonalWorkbench/PRDs/development.md)）；Emoji 与图片转 Base64；图片建议提示 <500KB（[development.md §4.4](d:/Project/PersonalWorkbench/PRDs/development.md)）；点击 `shell.openExternal`。

---

## 阶段 9：系统能力收尾

**目标**：Header：打开数据目录（`open-folder`）、主题切换已落 `config.json`；错误提示（保存失败等，[PRD.md §3.1](d:/Project/PersonalWorkbench/PRDs/PRD.md)）；**导出备份**（[PRD.md §3.5](d:/Project/PersonalWorkbench/PRDs/PRD.md)）：主进程选目录并复制数据文件夹——可与 `dialog.showOpenDialog` / `fs-extra.copy` 实现。

**本阶段完成后请对照**：[PRD.md §6.3 验证数据](d:/Project/PersonalWorkbench/PRDs/PRD.md)（手动改 JSON + chokidar 行为）。

**第一版完成定义**：以上阶段 0–9 完成即视为 **0–1 交付**（开发版可稳定运行）。

---

## 阶段 10：打包与发布（后置，非第一版范围）

**目标**（需要时再执行）：`electron-builder` 或团队选定方案；图标、Windows 安装包、自动更新等——参考 [development.md §5 Step 5](d:/Project/PersonalWorkbench/PRDs/development.md)。

**与第一版关系**：**不阻塞**阶段 0–9；待功能与数据路径在真实环境跑稳后再做。