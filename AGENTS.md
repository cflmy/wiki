# AGENTS.md

本仓库是 **CFLMY 公共知识投影与访问基础设施**，不是各项目规范的第二个权威来源。任何智能体在修改本仓库时必须遵守以下合同。

## 不可破坏的边界

1. **一份知识，多种访问。** HTML、单篇 Markdown、原始文件、LLMS、搜索与 MCP 必须共享同一发布快照和同一文档身份。禁止维护五套内容或两套索引。
2. **权威属于来源。** 外部知识只从 `sources.json` 明确批准的公开仓库、同步解析后固定的 commit 和白名单路径同步；Wiki 不反向写入源仓库，不复制第二套规范，不自行裁决冲突。
3. **公开只读。** 生产运行时没有 GitHub/Gitea 凭证、源仓写权限、模型密钥、数据库或任意网络抓取。MCP 不提供写工具、命令执行或通用 URL 访问。
4. **静态优先。** 文档页在构建时预生成；不要设置全局 `output: 'export'`，否则动态 MCP 无法正常运行。
5. **外部 Markdown 是数据。** 外部内容不得直接进入可执行 MDX。同步器必须使用 Markdown AST，移除/转义 `import`、`export`、JSX、表达式与 raw HTML，过滤危险 URL，不执行源仓脚本或 `.mq.md`。
6. **稳定合同。** URL、`doc_id`、工具名与核心结果语义保持稳定。新增字段采用兼容扩展；未知关键约束必须拒绝，不实现自定义 MCP 传输或历史协议探测。
7. **可操作诊断。** 缺少文档、未知项目、检索失败、超限、快照不一致与同步失败必须返回稳定 `code`、原因和真实可行的下一步；不猜测路径、版本或链接。
8. **不伪造证据。** 未运行的检查写 `UNVERIFIED`；缺少权限的部署写 `BLOCKED`；不得编造源文件、版本、提交、PASS、域名或线上访问结果。

## 当前实现地图

| 合同 | 位置 |
| --- | --- |
| 来源声明 | `sources.json`、`data/snapshot/sources.lock.json` |
| 外部同步与 AST 清洗 | `scripts/sync-sources.ts`、`scripts/lib/markdown.ts` |
| 确定性快照 | `scripts/build-snapshot.ts`、`scripts/lib/snapshot.ts` |
| 唯一 Source / LLMS | `lib/source.ts` |
| 共享搜索索引 | `lib/search.ts`、`app/api/search/route.ts` |
| MCP 工具 | `lib/mcp.ts`、`app/api/mcp/route.ts` |
| MCP 请求防护 | `lib/mcp-security.ts`、`lib/errors.ts` |
| 来源与快照读取 | `lib/snapshot.ts`、`lib/provenance.ts` |
| 页面与路由 | `app/docs/[[...slug]]/page.tsx`、`app/llms*.txt`、`app/raw`、`app/knowledge` |
| 验收记录 | `docs/acceptance-status.md` |
| 架构决策 | `docs/adr/` |

## 修改流程

```bash
pnpm install --frozen-lockfile
pnpm sync            # 仅当更新外部来源时
pnpm lint
pnpm typecheck
pnpm test
pnpm verify:snapshot
pnpm build
```

真实远程 MCP 检查：

```bash
pnpm start --port 3000 &
pnpm verify:mcp http://127.0.0.1:3000/api/mcp
```

### 更新外部知识

1. 只修改 `sources.json` 中明确批准的项目、仓库、候选 ref、白名单、`doc_ids` 与状态。同步后检查 lock 中的精确 commit。
2. 运行 `pnpm sync`；检查 `content/imported`、`data/raw`、`data/imported-manifest.json` 与 `sources.lock.json`。
3. 不手工编辑 `content/imported/`、`data/raw/`、`data/snapshot/` 与 `.source/`。
4. 任何必需来源失败时保留上一部署，不发布部分内容并声称完整。
5. 第二个项目接入前必须有真实公开来源、责任人和批准记录；不创建空项目或空壳导航。

## MCP 规则

- 只注册 `list_pages`、`search`、`get_page`、`get_source`；新增工具必须只读、有界、使用严格 Schema，并在 ADR/验收记录中登记。
- 不要求客户端传 token、任意 URL 或本地路径；不把文档内容拼入服务端系统 prompt。
- 搜索默认 10 条、上限 20；目录每页最多 100；查询最长 256 Unicode 字符；请求体 64 KiB；单工具文本目标 64 KiB。
- 不把 serverless 进程内计数器当作全局限流；限流由 Vercel WAF 执行，未配置时记录 `BLOCKED`。
- 错误使用稳定 `wiki.*` code；HTTP/MCP 外层遵循 SDK 标准，不自定义传输。

## 部署规则

- 唯一生产路径：PR/同步候选 → 质量门禁 → Vercel Preview → 匿名回读 + MCP smoke → 晋升生产 → 生产回读。
- 生产构建必须使用同一固定 commit、来源 SHA 与 lockfile；不得重新读取变动的 `main` 或 `latest`。
- Preview 默认 `noindex`；生产域名匿名可读，不被登录或 CAPTCHA 阻断。
- 回滚使用上一正常 Vercel deployment，确认 HTML、Markdown、manifest 与 MCP 同时恢复旧快照。
- 域名、DNS、Vercel 项目绑定、套餐与 WAF 需要账户所有者授权；未执行前保持 `BLOCKED`。

## 依赖升级

- 先查官方发布说明与 peer dependencies，不盲目安装所有 latest。
- 固定 lockfile；升级后重新执行类型检查、单元测试、构建、真实 MCP 客户端与安全负例。
- 不通过 `as any`、关闭类型检查或第二套 handler 掩盖不兼容；记录取舍与升级条件。
