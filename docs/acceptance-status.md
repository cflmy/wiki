# 验收状态（初始化轮次）

日期：2026-12-08  
范围：`cflmy/wiki` 初始化、M0 技术验证、M1 Marqdo 纵向投影、M2/M3 本地 P0 实现，以及 Issue #2 的双站架构/本地双构建。  
状态含义：`PASS` 有真实命令/输出；`UNVERIFIED` 未运行或证据不足；`BLOCKED` 缺少权限/账户/外部条件；`FAIL` 已失败。

> 本表不是上线声明。两平台 Preview/Production、域名、HTTPS、WAF 与真实双站公网客户端验收尚未执行。

## 已执行证据

| 命令 | 结果 |
| --- | --- |
| `pnpm install --frozen-lockfile` | PASS（pnpm 12.26.0，单一 lockfile） |
| `pnpm lint` | PASS（0 warnings / 0 errors） |
| `pnpm typecheck` | PASS（`next typegen && tsc --noEmit`） |
| `pnpm test` | PASS（7 tests：sanitizer/snapshot/errors） |
| `pnpm verify:snapshot` | PASS（确定性、原始字节 SHA-256、manifest 一致） |
| `pnpm build` | PASS（39 docs，完整路由构建，含 project LLMS） |
| `pnpm start` + HTTP 回读 | PASS（本地生产构建） |
| `pnpm verify:mcp http://127.0.0.1:3210/api/mcp` | PASS（官方 SDK 客户端；4 tools；快照/来源一致） |

## A01–A48

| ID | 场景 | 状态 | 证据 / 下一步 |
| --- | --- | --- | --- |
| A01 | 干净 checkout 构建 | PASS | 锁定依赖安装 + `pnpm build` 成功；CI 尚未在远程 runner 运行 |
| A02 | SDK 相容 | PASS | Fumadocs 16.20 / mcp-handler 2.5 / MCP SDK v2 / Zod 4 类型检查通过，无 any 绕过 |
| A03 | 官方工具复用 | PASS | 无自研 transport/独立搜索/数据库；薄工具层与例外记录于 ADR-0001 |
| A04 | 固定来源 | PASS | `sources.json` 为候选 ref；`sources.lock.json` 记录精确 40 位 SHA，CI 使用 `--from-lock` |
| A05 | 可重复构建 | PASS | `pnpm verify:snapshot` 两次生成比较；`generated_at` 不参与 ID |
| A06 | 白名单 | PASS | include/exclude 与 manifest 路径检查；未批准路径未进入生成树 |
| A07 | 路径攻击 | UNVERIFIED | 同步器有 symlink/traversal/size 检查，未执行专门攻击用例 |
| A08 | 同步故障 | UNVERIFIED | 未做 404/超时/校验失败的故障注入 |
| A09 | 规范状态 | PASS | frontmatter schema 限定状态；未把 proposed/historical 标为 current |
| A10 | current 冲突 | UNVERIFIED | 当前快照无冲突 current 文档，未做冲突注入 |
| A11 | 文档迁移 | UNVERIFIED | `doc_id` 合同已固定；未执行实际移动/重定向演练 |
| A12 | HTML | PASS | 本地生产构建匿名 GET `/docs/marqdo/cli/readme` 返回标题与正文 |
| A13 | 导航 | PASS | 本地 DocsLayout 项目树、面包屑、目录、代码复制渲染正常 |
| A14 | 可访问性 | UNVERIFIED | 未做键盘/对比度/读屏审计 |
| A15 | Markdown | PASS | `/docs/marqdo/cli/readme.md` 返回 `text/markdown; charset=utf-8`，非 HTML shell |
| A16 | 原始文件 | PASS | `/raw/marqdo/cli/readme.md` 返回原始 33,039 bytes；route 校验 SHA-256 |
| A17 | LLMS | PASS | `/llms.txt`、`/docs/marqdo/llms.txt`、`/docs/marqdo/llms-full.txt` 本地可读；绝对 URL |
| A18 | 聚合完整性 | PASS | `llms-full.txt` 约 757 KiB，低于 8 MiB；超限路径返回 413 与分片建议 |
| A19 | SEO | PASS | canonical、robots、sitemap 在 `WIKI_ALLOW_INDEXING=true` 本地构建中正确 |
| A20 | Preview | BLOCKED | 未创建 Vercel 项目/Preview；无账户授权 |
| A21 | 中文搜索 | PASS | MCP `search("CLI 合同")` 与网页索引命中中文章节 |
| A22 | 技术搜索 | PASS | 英文/CLI/符号查询的 spot check；未做 20 条完整基线 |
| A23 | 搜索一致 | PASS | Web 与 MCP 使用同一 `lib/search.ts` 实例与 tags；未做全量等价测试 |
| A24 | 远程协议 | PASS | 官方 `@modelcontextprotocol/client` 完成 initialize/list_tools |
| A25 | 工具调用 | PASS | list_pages/search/get_page/get_source 真实命中并返回来源 |
| A26 | 独立客户端 | PASS（受限） | 使用官方 SDK 客户端，非第三方 IDE/Agent；第三方接入仍建议复测 |
| A27 | 来源证据 | PASS | MCP 的 commit/SHA-256 与 manifest、原始文件一致 |
| A28 | 兼容演进 | UNVERIFIED | 未冻结旧客户端做新增字段回归 |
| A29 | 负例诊断 | PASS | 未知 doc_id/project、空搜索、超限均有 code/reason/suggestion |
| A30 | 只读边界 | PASS | `tools/list` 仅 4 个只读工具，均 `readOnlyHint: true` |
| A31 | MDX 注入 | PASS | `tests/sanitize.test.ts` 覆盖 import/export/JSX/表达式/raw HTML；代码块保留 |
| A32 | XSS | PASS | 危险 URL 过滤、raw HTML 实体化、CSP/`nosniff` |
| A33 | SSRF/文件访问 | PASS | 无外部抓取；raw 仅 manifest 映射 + `data/raw` 边界 |
| A34 | Origin/HTTP | PASS | `verify:mcp` 发送 `Origin: https://evil.example` 得到 403；匿名合法请求通过 |
| A35 | 请求/结果预算 | PASS（代码） | 64 KiB 流式 body、256 字符 query、20 搜索/100 目录/64 KiB 结果；未做全部压力用例 |
| A36 | 限流 | BLOCKED | 未配置 Vercel/EdgeOne 原生 WAF；应用不自称全局限流 |
| A37 | 秘密隔离 | PASS（检查） | 运行时无 GitHub/模型密钥；`GITHUB_TOKEN` 仅同步/CI |
| A38 | CI 权限 | UNVERIFIED | `.github/workflows/ci.yml` 已写，未在远程 GitHub 运行 |
| A39 | 公网 HTTPS | BLOCKED | 无 Vercel/DNS 权限；本地仅 HTTP |
| A40 | 跨入口快照 | PASS | HTML/MD/manifest/MCP 均绑定同一 `snapshot_id` |
| A41 | 源仓离线 | PASS | 运行时只读本地生成文件，不调用 GitHub |
| A42 | MCP 停用 | PASS（代码） | `WIKI_MCP_ENABLED=false` → 503；静态页面不受影响；未部署演练 |
| A43 | 回滚 | UNVERIFIED | 无生产 deployment 可回滚 |
| A44 | 独立项目更新 | UNVERIFIED | 仅接入 Marqdo；第二项目未批准 |
| A45 | 无变化同步 | UNVERIFIED | 未做重复同步的 no-op 生产更新测试 |
| A46 | 资源与成本 | UNVERIFIED | 无 Vercel 真实函数大小/延迟/费用数据 |
| A47 | 地区可达性 | UNVERIFIED | 仅本机回读；不声称中国大陆可达 |
| A48 | 维护接手 | PASS（文档） | README/AGENTS/ADR/deployment/security 已覆盖命令与边界；未做外部智能体复现 |

## 初始化轮次结论

已完成：

- 官方 Fumadocs + Next.js 应用、依赖锁定、类型检查与生产构建。
- Marqdo 真实公开文档的固定提交投影（32 篇外部文档 + 6 篇本地文档）。
- 确定性快照、HTML/Markdown/原始文件/LLMS/SEO/manifest。
- 共享搜索索引、过滤搜索页、只读 MCP（4 工具）、真实 SDK 客户端验收、负例与 Origin 防护。
- CI 配置、Vercel 配置、ADR、开发/部署/安全/验收文档。

仍未完成（不得标为 PASS）：

- Vercel 项目绑定、Preview/Production、域名、HTTPS、Preview 保护与生产匿名回读（BLOCKED）。
- 两平台原生 WAF 限流与成本观测（BLOCKED/UNVERIFIED）。
- 第二项目接入、故障注入、回滚演练、a11y、20 条搜索基线、地区可达性（UNVERIFIED）。

## 双站补充验收 D01–D42（Issue #2）

日期：2026-12-08  
说明：D 项要求真实两站生产证据；本地双构建只作为开发证据，不替代生产验收。

| ID | 场景 | 状态 | 证据 / 下一步 |
| --- | --- | --- | --- |
| D01 | 唯一应用 | PASS | 同一 `app/`、`lib/source.ts`、`lib/search.ts`、`lib/mcp.ts`；无平台业务复制 |
| D02 | 官方设施复用 | UNVERIFIED | Vercel 路径已验证；EdgeOne 首次构建因 Node 22.11 的 `require(ESM)` 失败，已改为 Node 22.21.1 + `--experimental-require-module`，本地 Node 22.21 构建通过；另已配置 pnpm public hoist，并移除 `outputFileTracingIncludes` + 将 raw 字节嵌入函数 bundle，规避 OpenNext `onBuild` 静态文件 unlink ENOENT；真实 EdgeOne 项目待重跑 |
| D03 | 同源候选 | UNVERIFIED | 两站未部署；本地 `.com`/`.cn` 构建得到同一 snapshot，但尚未形成真实双站部署证据 |
| D04 | 快照可重复 | PASS | `pnpm verify:snapshot` 显式用 `.cn` origin 重新生成，`snapshot_id` 不变；12 项测试通过 |
| D05 | 代码独立更新 | UNVERIFIED | 无真实平台部署；构建脚本与知识快照已分离 |
| D06 | 来源独立 | PASS | 运行时只读本地生成文件，不调用 GitHub；本地回读通过 |
| D07 | Vercel 直连 | BLOCKED | 无 Vercel 项目/DNS 权限，未验证无第三方反代 |
| D08 | EdgeOne 直连 | BLOCKED | 无 EdgeOne 项目/DNS 权限；`edgeone.json` 已修正 Node/ESM 构建问题并配置 pnpm public hoist/嵌入 raw 字节，本地等价构建通过，真实 EdgeOne 构建与绑定待重跑 |
| D09 | 大陆加速 | BLOCKED | 无备案/区域/大陆网络实测 |
| D10 | 双站 HTML | UNVERIFIED | `.com` 与 `.cn` 本地生产构建 200；真实生产未验证 |
| D11 | Markdown | UNVERIFIED | 两站本地 `.md` 返回文本且含 doc_id/snapshot；真实生产未验证 |
| D12 | 原始制品 | UNVERIFIED | 两站本地 raw 逐字节 SHA-256 通过；真实生产未验证 |
| D13 | LLMS | UNVERIFIED | 两站本地根/项目 LLMS 通过；真实生产未验证 |
| D14 | 站内链接 | PASS（代码） | `lib/site.ts` 当前站 origin、`renderUrl` 当前站；真实双站抓取未执行 |
| D15 | 域名切换 | PASS（代码） | `SiteSwitch` 保留路径/query/hash，不按 IP/UA 跳转；真实两站未验证 |
| D16 | SEO | UNVERIFIED | 本地 canonical `.cn`→`.com`、sitemap 本站；真实 Search Console 未验证 |
| D17 | MCP initialize | UNVERIFIED | 两站本地官方 SDK 通过；真实域名未验证 |
| D18 | 工具发现 | PASS（代码） | 共享 4 工具与 annotations；两站本地通过 |
| D19 | 中英文检索 | UNVERIFIED | 本地 spot check；20 条双站基线未执行 |
| D20 | MCP 读取/来源 | UNVERIFIED | 两站本地通过；真实双站未验证 |
| D21 | MCP 未知 ID | PASS（代码） | 两站本地返回 `wiki.document_not_found`；真实双站未验证 |
| D22 | MCP HTTP 语义 | UNVERIFIED | 本地通过 405/initialize/SSE；EdgeOne 真实媒体类型未验证 |
| D23 | MCP 不缓存 | UNVERIFIED | 应用 `no-store`；EdgeOne/Vercel CDN 实际规则未验证 |
| D24 | 路由映射 | UNVERIFIED | `edgeone.json` 重写已写；未在 EdgeOne 实测 `.md`/raw/MCP/404 |
| D25 | 匿名与 Origin | UNVERIFIED | 本地恶意 Origin 403；真实两站未验证 |
| D26 | 恶意输入 | UNVERIFIED | 本地 64 KiB/查询/路径防护；两站压力负例未执行 |
| D27 | 供应链安全 | PASS | AST sanitizer 测试；外部 MDX 不执行 |
| D28 | 凭证隔离 | UNVERIFIED | workflow 环境分离已写；未在真实 environment 运行 |
| D29 | 限流与费用 | BLOCKED | 两平台 WAF/套餐未配置 |
| D30 | 共享门禁 | UNVERIFIED | `deploy.yml` 已写为 `needs: quality`；未在 GitHub 运行 |
| D31 | 独立发布 | UNVERIFIED | job 独立且无 fail-fast；未制造单站失败演练 |
| D32 | 同候选重试 | UNVERIFIED | 未执行 |
| D33 | 并发与迟到 | UNVERIFIED | 未执行 |
| D34 | 跨站落后 | UNVERIFIED | `verify-sites` 可比较 snapshot；无真实 A/B 部署 |
| D35 | 单站回读失败 | UNVERIFIED | 未执行 |
| D36 | 双站回退 | UNVERIFIED | 无生产 deployment |
| D37 | MCP 停用恢复 | PASS（代码） | `WIKI_MCP_ENABLED=false` → 503；未部署演练 |
| D38 | 无跨站运行依赖 | PASS（代码） | 两站不 fetch 对站；真实断站演练未执行 |
| D39 | 快照缓存切换 | UNVERIFIED | 无真实缓存/CDN 配置 |
| D40 | 区域与性能 | UNVERIFIED | 无真实大陆/境外网络与平台延迟数据 |
| D41 | 证据真实性 | UNVERIFIED | 无平台部署 ID/生产快照证据 |
| D42 | 维护接手 | PASS（文档） | README/AGENTS/ADR/deployment/security 已更新；未外部智能体复现 |

### 本地双站构建证据

- 全球站构建：`NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.com NEXT_PUBLIC_SITE_KIND=global`
- 国内站构建：`NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.cn NEXT_PUBLIC_SITE_KIND=domestic`
- 两个本地生产构建均通过 `pnpm verify:sites` 的 136 项检查：
  - 全部文档 HTML、Markdown、raw；
  - canonical（`.cn` 指向 `.com`）；
  - 根/项目 LLMS 与本站链接；
  - sitemap/robots 本站 origin；
  - MCP 初始化、4 工具、检索、读取、来源、未知 ID。
- 两站本地快照相同：`a8a43034f8c5c6a1dcec2e88726b5ccb0068799daecc33106d9afa1d0a9d27fc`。
- 本地使用 Node `22.21.1` + `NODE_OPTIONS=--experimental-require-module` 复现 EdgeOne 构建路径，`.com`/`.cn` 构建均通过；这修复了首次 EdgeOne 构建的 `require() of ES Module` 错误。
- 已按 EdgeOne OpenNext 插件要求配置 `pnpm-workspace.yaml` 的 `publicHoistPattern: ['*']` 和 `.npmrc` 的 `public-hoist-pattern[]=*`，并在本地重新安装/构建验证。
- 移除 `outputFileTracingIncludes`，将 raw 字节写入 `data/snapshot/raw-embedded.json` 并由 `/raw` 路由从 bundle 读取；这同时消除了 EdgeOne `onBuild` 对 traced `data/` 文件 unlink 的 ENOENT 条件。需平台重跑确认。
- 站点品牌资源：`app/favicon.ico`、`public/brand/logo-black.svg`、`public/brand/logo-white.svg`；深色/浅色切换已编译进 CSS。
- 这仍不是 D07/D08/D09/D17 等真实生产验收。

## 结论

代码、配置与本地双站验证已完成到可在两个平台独立部署的程度。真实 Vercel/EdgeOne 项目、DNS、`.cn` 备案/区域、HTTPS、WAF、双站生产回读、单站失败与回退仍 **BLOCKED/UNVERIFIED**。在这些外部条件完成前，不应把 Issue #2 标为全部完成或关闭工单。
