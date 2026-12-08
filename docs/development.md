# 开发与维护

## 环境

- Node.js `>=22 <25`
- pnpm `12.26.0`（`corepack enable` 后由 `packageManager` 固定）
- 单一 `pnpm-lock.yaml`
- pnpm 12 设置（含 EdgeOne 需要的 `publicHoistPattern`）位于 `pnpm-workspace.yaml`

## 站点环境

| 变量 | 生产值 | 说明 |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `.com` 或 `.cn` origin | 本站链接、sitemap、robots、LLMS |
| `NEXT_PUBLIC_SITE_KIND` | `global` / `domestic` / `preview` | 站点身份与切换目标 |
| `WIKI_ALLOW_INDEXING` | `true` | 仅生产/受控本地构建 |
| `MCP_ALLOWED_ORIGINS` | 逗号分隔 | 额外浏览器 Origin |
| `NEXT_PUBLIC_CANONICAL_SELF` | `true` | 主域尚无等价页面时让本站自指 canonical；对齐后恢复 |

本地默认 `.com`。不要信任请求 Host 生成 canonical；canonical 固定为 `.com` 规范引用，本站链接使用构建时 origin。

## 首次启动

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

`dev` 先运行 `scripts/build-snapshot.ts`，再启动 Next.js。只修改 `content/local` 时不需要访问 GitHub。

## 目录

| 路径 | 说明 |
| --- | --- |
| `content/local/` | Wiki 自有 MDX，人工维护 |
| `content/imported/` | 外部 Markdown 生成的可信 MDX，禁止手工编辑 |
| `data/raw/` | 原始文件字节，禁止手工编辑 |
| `data/imported-manifest.json` | 外部导入记录 |
| `data/snapshot/sources.lock.json` | 固定来源 commit |
| `data/snapshot/manifest.json` | 发布快照与 `snapshot_id` |
| `data/snapshot/raw-embedded.json` | 原始字节的 base64 服务端副本；避免 EdgeOne 对 traced 静态文件执行 unlink |
| `lib/source.ts` | 唯一 Fumadocs Source 与 LLMS 渲染器 |
| `lib/search.ts` | Web 与 MCP 共享的搜索索引 |
| `lib/mcp.ts` | 只读 MCP 工具 |
| `scripts/` | 同步、快照、校验与 MCP 验收 |

## 修改本地文档

1. 在 `content/local/` 新建或修改 `.mdx`。
2. frontmatter 必须包含 `title`、`doc_id`、`project`、`status`、`owner`；`description` 建议填写。
3. `doc_id` 使用稳定小写 slug，不得复用或随路径任意改变。
4. 运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`。
5. 如果有导航分组，更新同目录 `meta.json`。

本地文档的原始文件是 MDX 本身，`/raw/...` 会返回带 frontmatter 的源文件。

## 更新外部来源

1. 在 `sources.json` 修改目标 commit、白名单、`doc_ids` 与 `statuses`。
2. 运行 `pnpm sync`。脚本会解析/使用固定 commit、下载 tarball、验证大小与 UTF-8、拒绝符号链接、计算 SHA-256、清洗 Markdown、生成 `content/imported` 与 `data/raw`。
3. 检查 `git diff`，确认没有未批准路径、没有第二套规范、没有断链。
4. 运行 `pnpm verify:snapshot && pnpm build`。
5. 通过 PR 审核后部署。`sources.json` 的 `ref` 应保持精确 SHA；不要把 `main`/`latest` 用于生产候选。

### 新增项目

必须先具备：

- 真实公开仓库与责任人
- 明确公开范围
- 稳定 `project` 与 `doc_id` 前缀
- 批准记录

然后添加 `sources.json` 的 project/source 条目，同步真实文档，不创建空项目。

## 快照与确定性

`scripts/build-snapshot.ts`：

- 读取 `data/imported-manifest.json`、`sources.lock.json` 与 `content/local`
- 计算每篇文档的内容哈希与原始字节 SHA-256
- 按 `doc_id` 排序
- 生成规范化 JSON，计算 `snapshot_id`
- 写 `data/snapshot/manifest.json` 与 `data/snapshot/raw-embedded.json`（原始字节 base64，供函数内读取）

`generated_at` 不参与 `snapshot_id`。相同来源、配置、生成规则与固定环境变量应得到相同 `snapshot_id`；`pnpm verify:snapshot` 会运行两次并比较。

## 测试

```bash
pnpm test          # sanitizer、snapshot、site、错误模型
pnpm verify:snapshot  # 确定性 + 域名无关 snapshot_id
```

真实远程 MCP：

```bash
pnpm start --port 3000 &
pnpm verify:mcp http://127.0.0.1:3000/api/mcp
```

`verify-mcp.ts` 使用官方 `@modelcontextprotocol/client`，覆盖初始化、工具发现、目录、检索、读取、来源、未知文档与恶意 Origin。

双站完整回读：

```bash
pnpm verify:sites https://wiki.cflmy.com https://wiki.cflmy.cn --expected-snapshot=<id>
pnpm verify:sites http://127.0.0.1:3212 --site-origin=https://wiki.cflmy.cn
```

国内站构建：

```bash
NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.cn NEXT_PUBLIC_SITE_KIND=domestic pnpm build
```

EdgeOne 的 `.md`/`.txt` 路径由 `edgeone.json` 重写；Vercel 使用 `next.config.mjs` rewrites。两平台共享同一 `lib/source.ts`、`lib/search.ts`、`lib/mcp.ts`。

## 质量门禁

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm verify:snapshot
pnpm build
```

CI 还执行 `pnpm sync --from-lock` 并检查生成目录没有差异，确保提交的外部投影可复现。双平台独立部署由 `.github/workflows/deploy.yml` 的 `vercel` / `edgeone` job 分别执行；单站失败不取消另一站。

## 常见问题

### `EBADF` / 只读缓存

本环境可能限制 `$HOME` 写入。使用工作区缓存：

```bash
export npm_config_cache="$PWD/.cache/npm"
export npm_config_store_dir="$PWD/.cache/pnpm-store"
export COREPACK_HOME="$PWD/.cache/corepack"
```

### 构建时 Shiki 报未知语言

已在 `source.config.ts` 设置 `fallbackLanguage: 'plaintext'`；新增语言仍应尽量使用受支持的标注。

### 外部文档出现 MDX 解析错误

不要手工修改 `content/imported`。检查 sanitizer 是否覆盖了新的 Markdown 结构，补充测试后重新 `pnpm sync`。

### MCP 客户端连不上

1. 确认 `/api/mcp` 返回标准初始化响应；
2. 确认没有发送不允许的 `Origin`；
3. 确认请求体不超过 64 KiB；
4. 确认 `WIKI_MCP_ENABLED` 未被设为 `false`；
5. 用 `pnpm verify:mcp` 复现，并记录 `request_id`。
