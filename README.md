# Atoms Demo

一个可运行的 **Atoms Demo**：通过和智能体团队对话，把一个想法变成可运行、可预览、可回溯的网页应用。

- 在线体验：
  - Vercel（HTTPS）：https://atoms-demo-neon.vercel.app （纯反向代理入口，回源到下方源站；国内直连 vercel.app 可能需要代理）
  - 源站直连：http://121.40.174.143:3000 （Docker 部署；配置 LLM API Key 后由真实模型驱动）
- 演示视频 / 截图：见 [`docs/screenshots/`](docs/screenshots/)
- 实现思路与取舍：[`docs/实现说明.md`](docs/实现说明.md)

## 界面预览

| 首页 | 对话构建 + 实时预览 |
| --- | --- |
| ![首页](docs/screenshots/01-home.png) | ![工作区](docs/screenshots/02-workspace-delivered.png) |

| 活动卡片与工具卡片 | 消息队列 |
| --- | --- |
| ![活动卡片](docs/screenshots/03-activity-tool-cards.png) | ![消息队列](docs/screenshots/04-message-queue.png) |

| 版本历史预览 | 移动端 |
| --- | --- |
| ![版本历史](docs/screenshots/05-version-history.png) | ![移动端](docs/screenshots/06-mobile.png) |

## 功能一览

| 能力 | 说明 |
| --- | --- |
| 智能体团队 | **Mike**（团队负责人）把需求整理成结构化**任务简报**并 `@Alex` 委派；**Alex**（工程师）写代码、校验并**交付版本** |
| 活动卡片 | 每条智能体消息附带「已处理 N 个步骤」，展开可见步骤说明与**工具卡片**（读取文件、生成简报、委派任务、生成代码 / 修改代码、写入文件、检查渲染、交付版本） |
| 增量修改（补丁模式） | 已有项目的后续修改优先由 Alex 输出 SEARCH/REPLACE **补丁**精确修改（输出小、快、不截断）；补丁失败自动回退为整文件重写，所有结果都经过静态校验 |
| 实时预览 | 右侧沙箱 iframe 实时展示生成的应用；支持桌面 / 移动端宽度、新标签打开、刷新 |
| 交付版本 | 每次任务结束生成一个命名版本（如「版本 1：主视觉上线」）；历史版本可随时**预览**与**还原**，每次还原新建版本、不删除历史 |
| 消息队列 | 团队忙碌时发送的新消息会进入队列；可**编辑 / 删除 / 上移下移**，当前任务结束后依次执行 |
| 中断与继续 | 可随时**停止当前任务**，已完成的步骤与成果保留；补充信息后再次发送，Mike 会把补充信息合并进更新版简报，Alex 从当前文件继续，不从头重建 |
| 消息操作 | 还原到某条消息之前的状态、复制、👍 / 👎 反馈（持久化） |
| 持久化 | 项目、消息、步骤、工具调用、版本快照、队列全部落盘 SQLite；服务重启自动恢复（孤立任务标记为已中断并继续排空队列） |
| 双引擎 | 配置 LLM API Key 时由真实大模型驱动（默认 DeepSeek，可切 OpenAI / Anthropic）；未配置时自动降级为内置脚本演示引擎，保证任何环境下都可完整体验 |

## 快速开始

```bash
# Node >= 20, pnpm 10
pnpm install
pnpm dev
# 打开 http://localhost:3000
```

不配置任何环境变量即可运行（**演示模式**：内置脚本引擎根据关键词生成/修改「落地页」「待办事项应用」模板）。

接入真实大模型：

```bash
cp .env.example .env.local
# 编辑 .env.local，填入：
# LLM_PROVIDER=deepseek
# LLM_API_KEY=sk-xxxxxxxx
# LLM_MODEL=deepseek-chat
pnpm dev
```

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `LLM_PROVIDER` | `auto` | `deepseek` / `openai` / `anthropic` / `fallback` / `auto`（按可用 API Key 自动判断） |
| `LLM_API_KEY` | – | 通用 API Key；也可用 `DEEPSEEK_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` |
| `LLM_MODEL` | `deepseek-chat`（DeepSeek） | 模型名；OpenAI / Anthropic 同理 |
| `LLM_BASE_URL` | 各 provider 官方地址 | 可指向代理或兼容端点 |
| `LLM_FALLBACK_ON_ERROR` | `true` | 模型调用失败时，空项目 / 模板项目自动降级为演示引擎 |
| `LLM_TIMEOUT_MS` | `120000` | 单次模型调用超时 |
| `LLM_MAX_TOKENS` | `16000` | 单次模型输出上限（首次整文件生成较大，DeepSeek V4 支持更大输出） |
| `DATABASE_PATH` | `./data/atoms.db` | SQLite 文件路径（Docker 中为 `/data/atoms.db`） |

## 架构

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js 客户端<br/>聊天 / 活动卡片 / 版本 / 预览]
  end

  subgraph Server["Next.js Node 进程（单容器）"]
    API["API Routes<br/>state / messages / queue / stop / restore / preview"]
    RT[runtime.ts<br/>队列 drain · 停止 · 重启恢复]
    ORCH[orchestrator.ts<br/>Mike → 简报 → Alex → 工具 → 交付]
    LLM[llm.ts<br/>DeepSeek / OpenAI / Anthropic]
    FB[fallback engine<br/>脚本演示引擎]
    PREV[preview<br/>内联组装 + 静态校验]
    DB[(SQLite · libsql<br/>jobs/messages/steps/versions/files)]
  end

  UI -- "自适应轮询 state (忙碌 700ms / 空闲 3.5s)" --> API
  API --> DB
  API --> RT
  RT --> ORCH
  ORCH --> LLM
  ORCH --> FB
  ORCH --> DB
  ORCH --> PREV
  UI -- "iframe + CSP sandbox" --> PREV
```

### 关键设计

- **测试运行时为单容器单进程**：队列、Stop 信号与写事务都在进程内完成（`globalThis` 单例 + 进程级写锁），无需外部队列 / Redis。多副本部署不在支持范围内。
- **数据库即唯一真相**：所有运行时状态（消息、步骤、工具调用、版本、队列、当前工作区文件）都持久化；前端用 DB 驱动的**自适应轮询**（忙碌 700ms / 空闲 3.5s）获取全量快照，刷新页面、断线重连、服务重启都能自愈，无需 SSE 重连游标。
- **版本是完整不可变快照**：三文件应用体积很小，历史版本预览 / 还原 / 「还原到某条消息之前」都只需读取快照；还原永远新建版本，不删除历史。
- **原子交付**：静态校验（结构 / JS 语法 / 禁止外部资源与存储 / 体积上限）通过后，在一个 SQLite 事务里同时写入工作区文件、版本快照、消息状态与项目指针；中途停止不会留下半成品。
- **预览沙箱**：生成的应用以 `sandbox="allow-scripts allow-forms allow-modals"`（**没有** `allow-same-origin`）的 iframe 运行在 opaque origin 中，响应头附带严格 CSP（`connect-src 'none'`、`default-src 'none'`、`sandbox ...`），无法访问主站 DOM、Cookie、存储或网络。
- **整文件生成 + 补丁迭代**：首次构建由 Alex 返回 `index.html / styles.css / app.js` 三个完整文件；已有项目的后续修改优先走 SEARCH/REPLACE 补丁（`lib/agent/patch.ts`，search 需在文件中唯一匹配、多条按序应用、失败不落盘），补丁应用或校验失败带反馈重试，再失败自动回退为整文件重写。所有结果都经过静态检查（结构 / JS 语法 / 禁止外部资源与存储 / 体积上限）。
- **Stop / Resume**：Stop 通过 `AbortController` 在步骤边界与模型请求中立即生效；下一轮消息被认领时自动带上 `resumedFromRunId`，Mike 得到「被中断的任务请求 + 已完成步骤 + 用户补充信息」，合并成新一版简报。

### API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 + 当前引擎信息（Docker healthcheck） |
| GET / POST | `/api/projects` | 最近项目列表 / 创建项目（带首条消息） |
| GET | `/api/projects/:id/state` | 工作区全量快照（消息 + 活动 + 队列 + 版本 + 能力） |
| POST | `/api/projects/:id/messages` | 发送消息（空闲立即执行，忙碌进入队列） |
| PATCH / DELETE | `/api/projects/:id/messages/:messageId` | 仅排队中的消息可编辑 / 删除 |
| POST | `/api/projects/:id/queue/reorder` | 调整队列顺序（需为当前队列的完整排列） |
| POST | `/api/projects/:id/stop` | 停止当前任务 |
| POST | `/api/projects/:id/restore` | `{type:'version', versionId}` 或 `{type:'message', messageId}` |
| PUT | `/api/projects/:id/messages/:messageId/feedback` | 👍 / 👎 / 取消 |
| GET | `/api/projects/:id/preview?versionId=` | 自包含预览 HTML（带 CSP / sandbox 头） |

### 数据表

`projects` · `messages` · `runs` · `steps` · `tool_calls` · `versions` · `files`（工作区草稿）——见 [`lib/db/schema.ts`](lib/db/schema.ts)。队列直接通过 `messages.status='queued' + queue_position` 建模；`runs.base_files_json` 记录任务开始前的工作区快照，用于「还原到这条消息之前」。

## Docker 部署

```bash
cp .env.example .env       # 填入真实的 LLM_API_KEY 等
docker compose up -d --build
docker compose logs -f app
curl http://127.0.0.1:3000/api/health
```

- SQLite 持久化在命名卷 `atoms-data` 的 `/data/atoms.db`，容器重建不丢数据。
- 默认只绑定 `127.0.0.1:3000`，推荐由宿主机 nginx / caddy 反代并启用 HTTPS；如需直接通过 `IP:3000` 访问，在 `.env` 中设置 `BIND_ADDR=0.0.0.0` 并放行安全组。
- **请保持单实例**（不要 `--scale` / 多副本），原因见上文「关键设计」。
- 构建时使用 `registry.npmmirror.com` 镜像源（见 `.npmrc`），国内服务器构建更快。

### Vercel 部署（vercel.app 反向代理）

仓库的 `deploy/vercel-proxy/` 是只含 `vercel.json` 的纯代理工程（`framework: null`，把所有路径 rewrite 到源站 `http://121.40.174.143:3000/$1`，不构建 Next 应用）：

```bash
cd deploy/vercel-proxy
vercel --prod --project atoms-demo --create-if-missing
# 生产地址：https://atoms-demo-neon.vercel.app
```

- 应用逻辑、SQLite 数据与 Agent 运行时仍在源站；vercel.app 只是 HTTPS 反向代理入口，功能与 IP 链接完全一致（已实测 /api、预览 CSP 头、iframe 沙箱、轮询与真实 LLM 全流程）。
- Vercel 的 `vercel.json` rewrites 在文件系统之后生效，所以必须用这个独立小目录部署（直接部署仓库根目录会让 Next 应用接管路由）。
- 换源站时改 `deploy/vercel-proxy/vercel.json` 的 `destination` 后重新执行 `vercel --prod` 即可。

## 开发

```bash
pnpm dev         # 开发服务器
pnpm lint        # ESLint
pnpm typecheck   # TypeScript
pnpm test        # Vitest 单元测试（组装 / 校验 / 降级引擎 / JSON 解析）
pnpm build       # 生产构建（standalone）
```

目录结构：

```
app/                  页面与 API Routes（App Router）
  page.tsx            首页（新建项目 + 最近项目）
  p/[id]/page.tsx     工作区（左对话 / 右预览）
  api/                REST API
components/
  home/               首页输入框、项目列表
  workspace/          聊天面板、消息、简报 / 活动 / 工具 / 版本卡片、队列、输入框、预览面板
lib/
  db/                 Drizzle schema、DDL、查询与写入（含队列 / 停止 / 恢复 / 还原）
  agent/              运行时、编排、Prompt、LLM 适配、降级脚本引擎
  preview/            内联组装、静态校验
tests/                Vitest 单测
docs/                 实现说明与截图
```

## 已知限制

- 生成的应用是**静态单页应用**（原生 HTML/CSS/JS，三文件，内存态）：不支持多文件工程、构建步骤、外部 API 与本地存储（这是沙箱安全策略的一部分）。
- 未做登录与多租户：项目通过链接访问；公开链接带按 IP 的简单内存限流。
- 单进程运行模型：不支持多副本水平扩展。
- 模板演示引擎仅内置「落地页」「待办事项应用」两个模板，用于无 API Key 时兜底；真实生成能力依赖所配置的 LLM。

更完整的取舍说明、完成度清单与后续规划见 [`docs/实现说明.md`](docs/实现说明.md)。
