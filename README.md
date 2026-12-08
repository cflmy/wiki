# CFLMY Wiki

CFLMY 生态的公共知识门户：**人类可读、AI 可检索、来源可验证**。本仓库承载一个 Fumadocs + Next.js 应用、一个公开主域名、一个 Vercel 项目和唯一的只读远程 MCP endpoint。

- 公共阅读：`/docs/<doc_id>`
- AI 阅读：`/docs/<doc_id>.md`、`/llms.txt`、`/llms-full.txt`、项目级 `/docs/<project>/llms.txt`
- 原始文件：`/raw/<doc_id>.<ext>`（按 manifest 映射，不按文件系统路径猜测）
- 远程 MCP：`/api/mcp`（标准 Streamable HTTP，无状态、只读）
- 快照清单：`/knowledge/manifest.json`

> 本仓库是公共知识投影与访问基础设施，不是各项目规范的第二个权威来源。外部知识只从批准的公开仓库、精确提交和白名单路径同步；所有入口共享同一 `snapshot_id`。

## 当前状态

| 项 | 状态 | 证据 |
| --- | --- | --- |
| 官方 Fumadocs 模板、依赖锁定 | **PASS** | `pnpm install --frozen-lockfile`、`pnpm build` |
| 类型检查 / lint / 单元测试 | **PASS** | `pnpm typecheck`、`pnpm lint`、`pnpm test` |
| 确定性快照与来源摘要 | **PASS** | `pnpm verify:snapshot` |
| HTML / Markdown / 原始文件 / LLMS / manifest | **PASS（本地生产构建）** | `pnpm start` + HTTP 回读 |
| 远程 MCP + 真实 SDK 客户端 | **PASS（本地生产构建）** | `pnpm verify:mcp http://127.0.0.1:3000/api/mcp` |
| Vercel Preview/Production、域名、HTTPS | **BLOCKED** | 需要仓库所有者授权 Vercel 项目、DNS 与账户 |
| Vercel WAF 限流 | **BLOCKED** | 需要 Vercel 套餐与账户规则配置 |
| 搜索 top-5 命中率基线 | **UNVERIFIED** | 需真实查询集与人工判定 |

完整 A01–A48 验收矩阵见 [`docs/acceptance-status.md`](docs/acceptance-status.md)。未运行的检查不会被标为 PASS。

## 快速开始

要求 Node.js `>=22 <25`、pnpm `12.26.0`（`corepack enable` 自动使用 `packageManager`）。

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` 会先生成确定性快照，再启动 Next.js。只阅读本地 `content/local` 时不需要访问 GitHub。

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 生成快照并启动开发服务器 |
| `pnpm build` | 生成快照并执行生产构建 |
| `pnpm start` | 启动生产构建（不重新生成快照） |
| `pnpm sync` | 从 `sources.json` 的固定提交重新导入外部知识 |
| `pnpm sync --from-lock` | 使用现有 lock 的精确提交重新导入（CI 使用） |
| `pnpm verify:snapshot` | 校验确定性、原始字节摘要与 manifest |
| `pnpm verify:mcp <url>` | 用官方 MCP SDK 客户端验证真实远程 endpoint |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | 质量门禁 |

## 架构

```text
Marqdo 责任仓库（公开，固定 commit）
        │  scripts/sync-sources.ts
        ▼
content/imported + data/raw + sources.lock.json
        │  scripts/build-snapshot.ts
        ▼
data/snapshot/manifest.json（snapshot_id）
        │
        ├── Fumadocs Source ── HTML / .md / LLMS / search
        └── MCP tools ──────── /api/mcp（Vercel Function）
```

- **单一应用**：一个 Next.js 应用、一个 Vercel 项目、一个公开域名。
- **静态优先**：文档页构建时预生成；只有 `/api/mcp`、`/api/search`、`/raw` 等必要请求使用函数。
- **一份知识**：HTML、Markdown、原始文件、LLMS、搜索与 MCP 共享同一源和同一快照。
- **运行时无 Git**：生产不访问 GitHub，不持有源仓凭证；源站离线不影响已发布快照。
- **外部 Markdown 是数据**：同步器用 Markdown AST 移除/转义 MDX 可执行结构，生成受信任的 MDX；不直接执行源仓脚本或 `.mq.md`。

### 目录

| 路径 | 内容 |
| --- | --- |
| `content/local/` | Wiki 自有文档（人工维护，代码审核） |
| `content/imported/` | 从固定提交生成的外部文档（**禁止手工编辑**） |
| `data/raw/` | 原始文件字节（生成） |
| `data/snapshot/` | 确定性 manifest、lock 与原始文件映射（生成） |
| `sources.json` | 唯一外部来源声明与白名单 |
| `lib/source.ts` | 唯一 Fumadocs Source / LLMS 入口 |
| `lib/search.ts` | Web 与 MCP 共享的搜索索引 |
| `lib/mcp.ts` | 只读 MCP 工具（薄适配层） |
| `scripts/` | 同步、快照、校验与 MCP 验收 |
| `docs/` | 开发、部署、安全、ADR 与验收记录 |

## 来源与文档身份

`sources.json` 中的 `ref` 是候选分支策略；每次同步解析为精确 SHA，`data/snapshot/sources.lock.json` 记录实际发布身份。CI 使用 `--from-lock`，生产构建不会重新解析分支。更新来源时：

1. 修改 `sources.json` 的目标 SHA 与白名单；
2. 运行 `pnpm sync`，检查 `content/imported` 与来源映射；
3. 运行 `pnpm verify:snapshot && pnpm build`；
4. 通过 PR 审核后部署。生产构建不会重新解析 `main` 或 `latest`。

`doc_id` 是稳定身份（例如 `marqdo/cli/readme`），与 Git 路径分离。路径移动时保留 `doc_id` 与 URL，必要时配置重定向。相同 `doc_id` 多来源冲突会阻断构建。

## MCP

```json
{
  "mcpServers": {
    "cflmy-wiki": {
      "url": "https://wiki.cflmy.com/api/mcp"
    }
  }
}
```

工具（只读）：

| 工具 | 输入 | 输出 |
| --- | --- | --- |
| `list_pages` | `project?`、`status?`、`limit?` | 有界目录、状态、URL、来源 |
| `search` | `query`、`project?`、`status?`、`limit?` | 同网页索引的章节结果、快照 ID |
| `get_page` | `doc_id`、`section?` | Markdown、来源、`complete` 标志 |
| `get_source` | `doc_id` | 固定 commit/path/SHA-256/原始文件 |

无状态、无数据库、无 Redis、无写工具、无任意 URL 抓取。请求体上限 64 KiB，查询上限 256 个 Unicode 字符，单结果目标 64 KiB；超限返回明确 `complete: false` 与下一步。

## 安全

- 生产运行时没有 GitHub/Gitea 凭证、模型密钥、写权限或任意网络访问。
- MCP 校验 `Origin`（存在时）、请求体与输入；响应带 `nosniff`、`no-store`、`noindex`。
- 外部 MDX 的 `import`/`export`/JSX/表达式/raw HTML 被 AST 层移除或转义；危险链接过滤；远程图片不加载。
- 原始文件按 `text/plain` 返回并校验 SHA-256，不按扩展名嗅探。
- Vercel WAF 限流是部署侧必做项；未配置前不声称具备全局限流。可通过 `WIKI_MCP_ENABLED=false` 临时停用 MCP，静态阅读不受影响。

## 部署

`vercel.json` 已声明 Next.js 预设、pnpm 安装/构建命令与区域；`next.config.mjs` 没有全局 `output: 'export'`。完整步骤、Preview 门禁、生产回读与回滚见 [`docs/deployment.md`](docs/deployment.md)。

**当前未部署**：没有 Vercel 账户授权、项目绑定或 DNS 权限，因此生产 URL、域名、HTTPS、Preview 保护与 WAF 均为 `BLOCKED`，不得把本地 smoke 当作生产验收。

## 长期规则

见 [`AGENTS.md`](AGENTS.md) 与 [`docs/adr/0001-initial-stack-and-boundaries.md`](docs/adr/0001-initial-stack-and-boundaries.md)。任何未运行的验收保持 `UNVERIFIED`；任何缺少权限的部署保持 `BLOCKED`。
