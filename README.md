# CFLMY Wiki

CFLMY 生态的公共知识门户：**人类可读、AI 可检索、来源可验证**。

同一个源码仓库、同一套 Fumadocs + Next.js 应用、同一份冻结知识快照，部署为两个独立、完整的公开站点：

| 站点 | 生产域名 | 平台 | 原生 CDN | MCP |
| --- | --- | --- | --- | --- |
| 全球站 | `https://wiki.cflmy.com` | Vercel | Vercel 原生 CDN | `/api/mcp` |
| 国内站 | `https://wiki.cflmy.cn` | EdgeOne Makers | EdgeOne 原生 CDN | `/api/mcp` |

两站都提供 HTML、搜索、Markdown、原始文件、LLMS、来源清单和只读远程 MCP；`.cn` 不是 `.com` 的反向代理或网页降级镜像。两站不互相回源，也不在运行时依赖对方。

> 本仓库是公共知识投影与访问基础设施，不是各项目规范的第二个权威来源。外部知识只从批准的公开仓库、同步固定的提交和白名单路径导入；所有入口共享同一 `snapshot_id`。

## 当前状态

| 项 | 状态 | 证据 |
| --- | --- | --- |
| 官方 Fumadocs + Next.js 应用、依赖锁定 | **PASS** | `pnpm install --frozen-lockfile`、`pnpm build` |
| 类型检查 / lint / 单元测试 | **PASS** | `pnpm typecheck`、`pnpm lint`、`pnpm test` |
| 确定性、与域名无关的快照 | **PASS** | `pnpm verify:snapshot` |
| 全球站 `.com` 本地生产构建回读 | **PASS** | 136 项双入口检查、真实 MCP SDK |
| 国内站 `.cn` 本地生产构建回读 | **PASS** | 136 项双入口检查、canonical 指向 `.com` |
| Vercel / EdgeOne 实际生产绑定 | **BLOCKED** | 需要账户、DNS、备案/区域与部署凭证 |
| 双域 HTTPS、WAF、真实回退 | **BLOCKED** | 未获得平台和 DNS 权限 |
| 大陆网络可达性与真实双站回读 | **UNVERIFIED** | 未执行真实大陆网络测试 |
| 搜索 top-5 命中率基线 | **UNVERIFIED** | 需真实查询集与人工判定 |

完整 A01–A48 与 D01–D42 记录见 [`docs/acceptance-status.md`](docs/acceptance-status.md)。未运行项不会被标为 PASS。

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
| `pnpm sync` | 解析 `sources.json` 候选 ref，固定 commit 并重新导入 |
| `pnpm sync --from-lock` | 使用现有 lock 的精确提交重新导入（CI 使用） |
| `pnpm verify:snapshot` | 校验确定性、域名独立性、原始字节摘要与 manifest |
| `pnpm verify:mcp <url>` | 单站真实 MCP SDK 验收 |
| `pnpm verify:sites <url...>` | 双站/单站完整回读，比较快照、canonical、来源与工具合同 |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | 质量门禁 |

## 架构

```text
Marqdo 责任仓库（公开，固定 commit）
        │  scripts/sync-sources.ts
        ▼
content/imported + data/raw + sources.lock.json
        │  scripts/build-snapshot.ts
        ▼
data/snapshot/manifest.json（snapshot_id，与站点域名无关）
        │
        ├── 共享 Fumadocs Source / Search / LLMS / MCP 工具注册
        ├── Vercel 构建 ──► wiki.cflmy.com（原生 CDN + Functions）
        └── EdgeOne 构建 ─► wiki.cflmy.cn（原生 CDN + Functions）
```

- **一个源码仓库、一套应用核心、一套知识投影流程、两个独立生产部署。**
- **静态优先**：文档页构建时预生成；只有 `/api/mcp`、`/api/search`、`/raw` 等必要请求使用函数。
- **一份知识**：HTML、Markdown、原始文件、LLMS、搜索与 MCP 共享同一源和同一快照。
- **同源发布、独立晋升**：两站可使用不同应用制品，但不能各自同步上游知识；单站失败不阻塞另一站合格更新。
- **运行时无 Git**：生产不访问 GitHub，不持有源仓凭证；源站离线不影响已发布快照。
- **外部 Markdown 是数据**：同步器用 Markdown AST 移除/转义 MDX 可执行结构，生成受信任的 MDX；不直接执行源仓脚本或 `.mq.md`。

### 目录

| 路径 | 内容 |
| --- | --- |
| `app/` | 唯一 Next.js / Fumadocs 应用 |
| `content/local/` | Wiki 自有文档（人工维护，代码审核） |
| `content/imported/` | 从固定提交生成的外部文档（**禁止手工编辑**） |
| `data/raw/` | 原始文件字节（生成） |
| `data/snapshot/` | 确定性 manifest、lock 与原始文件映射（生成） |
| `sources.json` | 唯一外部来源声明与白名单 |
| `lib/site.ts` | 双站 origin、canonical 与预览策略 |
| `lib/source.ts` | 唯一 Fumadocs Source / LLMS 入口 |
| `lib/search.ts` | Web 与 MCP 共享的搜索索引 |
| `lib/mcp.ts` | 只读 MCP 工具（薄适配层） |
| `vercel.json` / `edgeone.json` | 两个平台的部署适配 |
| `scripts/` | 同步、快照、单站/双站校验 |
| `.github/workflows/` | 共享门禁、来源同步、双平台独立部署 |
| `docs/` | 开发、部署、安全、ADR 与验收记录 |


## 品牌资源

- `app/favicon.ico`：透明背景的白色站点图标。
- `public/brand/logo-black.svg`：浅色模式的黑色站点 logo。
- `public/brand/logo-white.svg`：深色模式的白色站点 logo。
- 导航使用 `SiteLogo`，通过 CSS 随 Fumadocs 深色主题切换；品牌资源不引入第三方远程加载。

## 双站公共合同

两站使用相同路径与 `doc_id`：

| 路径 | 行为 |
| --- | --- |
| `/docs/<doc_id>` | 本站 HTML，站内导航默认本站 |
| `/docs/<doc_id>.md` | UTF-8 派生 Markdown，`text/markdown` |
| `/raw/<doc_id>.<original-extension>` | 按 manifest 白名单返回原始字节，保留 `.mq.md` |
| `/llms.txt`、`/llms-full.txt` | 本站绝对链接的全站 AI 入口 |
| `/docs/<project>/llms.txt`、`/docs/<project>/llms-full.txt` | 本站项目级 AI 入口 |
| `/knowledge/manifest.json` | 同一公开快照身份、来源与目录 |
| `/api/mcp` | 本站实例；同一工具合同 |
| `/sitemap.xml`、`/robots.txt` | 本站发现策略 |

- 站内链接、搜索结果、LLMS 与 MCP 的可读取地址默认指向当前站点，不隐性依赖对站。
- `canonical_url` 固定为 `.com` 规范引用；`.com` 页面自指，`.cn` 等价页面 canonical 指向 `.com`。两站 manifest 与原始文件保持同一 `snapshot_id`。
- 两站都有低干扰的“全球站 / 国内站”切换，保留当前路径；不按 IP、语言或 UA 强制跨域跳转。
- Preview 使用独立平台 URL，不收录，不占用生产域名。

## 来源与文档身份

`sources.json` 中的 `ref` 是候选选择策略；每次同步解析为精确 SHA，`data/snapshot/sources.lock.json` 记录实际发布身份。CI 使用 `--from-lock`，生产构建不会重新解析分支。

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

国内网络把 URL 换成 `https://wiki.cflmy.cn/api/mcp` 即可；通常只选一个，避免两个重复工具集增加模型混淆。

工具（只读）：

| 工具 | 输入 | 输出 |
| --- | --- | --- |
| `list_pages` | `project?`、`status?`、`limit?` | 有界目录、状态、URL、来源 |
| `search` | `query`、`project?`、`status?`、`limit?` | 同网页索引的章节结果、快照 ID |
| `get_page` | `doc_id`、`section?` | Markdown、来源、`complete` 标志 |
| `get_source` | `doc_id` | 固定 commit/path/SHA-256/原始文件 |

无状态、无数据库、无 Redis、无写工具、无任意 URL 抓取。请求体上限 64 KiB，查询上限 256 个 Unicode 字符，单结果目标 64 KiB；超限返回明确 `complete: false` 与下一步。

## 安全

- 生产运行时没有 GitHub/Gitea 凭证、模型密钥、写权限或任意网络访问；两平台发布凭证分环境、最小权限。
- MCP 校验 `Origin`（存在时）、请求体与输入；响应带 `nosniff`、`no-store`、`noindex`。
- 外部 MDX 的 `import`/`export`/JSX/表达式/raw HTML 被 AST 层移除或转义；危险链接过滤；远程图片不加载。
- 原始文件按 `text/plain` 返回并校验 SHA-256，不按扩展名嗅探。
- 两平台分别使用原生 WAF/限流；未配置前不声称具备全局限流。可通过 `WIKI_MCP_ENABLED=false` 临时停用本站 MCP，静态阅读不受影响。

## 部署

`vercel.json` 与 `edgeone.json` 已声明两个平台的构建、重写和运行时配置；Next.js 没有全局 `output: 'export'`。

- `.com`：Vercel 原生 CDN，DNS 直连 Vercel，不叠加第三方 CDN/反代。
- `.cn`：EdgeOne Makers 原生 CDN，`edgeone.json` 重写 `.md`/项目 LLMS 路径，不回源 `.com`。
- 两站独立构建/晋升/回读/回退；共享 GitHub Actions 质量门禁。

**当前未部署**：没有 Vercel/EdgeOne 账户授权、项目绑定或 DNS 权限，生产 URL、域名、HTTPS、Preview 保护、WAF 与真实双站回读均为 `BLOCKED`，不得把本地 smoke 当作生产验收。完整步骤见 [`docs/deployment.md`](docs/deployment.md)。

## 长期规则

见 [`AGENTS.md`](AGENTS.md) 与 [`ADR-0002`](docs/adr/0002-dual-site-deployment.md)。任何未运行的验收保持 `UNVERIFIED`；任何缺少权限的部署保持 `BLOCKED`。
