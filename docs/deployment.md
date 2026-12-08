# 部署、回读与回滚

本文件是操作手册，不是已完成部署的声明。当前仓库没有 Vercel 账户授权、项目绑定或 DNS 权限，因此生产 URL、域名、HTTPS、Preview 保护与 WAF 均标记为 **BLOCKED**。

## 0. 前置条件（由账户所有者完成）

- [ ] 确认 `cflmy/wiki` 的 GitHub 仓库所有者与 Vercel 账户所有者。
- [ ] 确认域名归属；建议主域 `wiki.cflmy.com`，但不得在未配置 DNS 时声称已上线。
- [ ] 创建 Vercel 项目并导入 `cflmy/wiki`，框架选择 Next.js。
- [ ] 确认套餐（Hobby 个人非商业限制）、函数/带宽/构建额度、WAF 与限流计费。
- [ ] 启用账户 MFA；部署凭证只存放在受保护的 CI 环境或 Vercel 项目设置。
- [ ] 决定唯一生产晋升路径：Vercel Git 自动部署，或 CI 预构建部署。两者只能启用一种。

## 1. 本地生产构建

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm verify:snapshot
NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.com WIKI_ALLOW_INDEXING=true pnpm build
```

构建会先运行 `scripts/build-snapshot.ts`。生产候选必须记录：

- Wiki Git commit
- `data/snapshot/sources.lock.json` 中的来源 commit
- `data/snapshot/manifest.json` 的 `snapshot_id`
- Node/pnpm 版本与 lockfile 摘要

## 2. Preview

推荐使用 Vercel CLI 预构建部署，把同一固定制品送入 Preview：

```bash
vercel pull --yes --environment=preview
vercel build
vercel deploy --prebuilt
```

需要 `VERCEL_TOKEN`、`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`。Preview 必须：

- 默认 `noindex`（代码在 `VERCEL_ENV !== 'production'` 时输出 noindex）；
- 若启用 Deployment Protection，测试凭证只用于测试，不提交代码或写入公开 README；
- 不被搜索引擎收录；
- 与生产使用同一套来源 lock、快照生成器和 lockfile。

## 3. Preview 回读

对 Preview URL 执行匿名 GET（若保护开启，使用测试凭证）：

```bash
BASE=https://<preview-url>
curl -fsS "$BASE/" | grep -q "CFLMY Wiki"
curl -fsS "$BASE/docs/marqdo/cli/readme" | grep -q "Marqdo CLI"
curl -fsS "$BASE/docs/marqdo/cli/readme.md" | head
curl -fsS "$BASE/llms.txt" | head
curl -fsS "$BASE/knowledge/manifest.json" | python3 -m json.tool | head
curl -fsS "$BASE/raw/marqdo/cli/readme.md" | sha256sum
```

再启动真实 MCP 客户端：

```bash
pnpm verify:mcp "$BASE/api/mcp"
```

记录实际 HTTP 状态、内容类型、`snapshot_id`、工具名、来源 commit 与失败项。Preview 不代表生产验收。

## 4. 生产晋升

只能选择一种路径：

### A. Vercel Git 自动部署

- 受保护分支合并后由 Vercel 构建；
- 必须确认 Vercel 构建使用同一 commit、lockfile 与来源 lock；
- GitHub Actions 仍是质量门禁的唯一权威，Vercel 不定义第二套业务构建规范。

### B. CI 预构建部署

```bash
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

必须从已通过门禁的同一候选构建，不得在生产构建中重新读取变动的 `main` 或解析新的 `latest`。若平台要求重新构建，必须使用同一固定 commit、来源 SHA 与锁文件，并核验 `snapshot_id`。

## 5. 生产回读

```bash
BASE=https://wiki.cflmy.com
for path in / /docs /docs/marqdo/cli/readme /docs/marqdo/cli/readme.md \
  /docs/marqdo/llms.txt /docs/marqdo/llms-full.txt /llms.txt /llms-full.txt \
  /knowledge/manifest.json /sitemap.xml /robots.txt; do
  printf '%s ' "$path"
  curl -fsS -o /dev/null -w '%{http_code} %{content_type}\n' "$BASE$path"
done
```

必须核对：

- HTML 直接含标题与正文（不依赖客户端 JS 才有内容）；
- canonical 指向生产主域；
- `snapshot_id` 在 HTML 页脚、Markdown 响应头、manifest 与 MCP 结果中一致；
- `/raw/...` 字节 SHA-256 与 manifest 一致；
- `/llms-full.txt` 未超过 8 MiB，或在超限时返回明确分片；
- MCP 用真实 SDK 客户端完成初始化、发现、检索、读取与来源查询；
- 生产匿名可读，不被登录、CAPTCHA 或全局 Deployment Protection 阻断。

记录部署 ID、Git SHA、来源 commit、`snapshot_id`、时间、测试命令与证据。未执行项写 `UNVERIFIED`。

## 6. 域名与 HTTPS

1. 在 Vercel 项目添加 `wiki.cflmy.com`。
2. 按 Vercel 控制台给出的记录配置 DNS。
3. 等待证书签发，验证 HTTPS、主域 canonical 与别名重定向。
4. 未获 DNS 权限时，只能在 `*.vercel.app` 上验证候选，并明确记录自定义域 `BLOCKED`。

## 7. WAF / 限流

在 Vercel Firewall 对 `/api/mcp` 配置限流。初始建议按 IP 60 请求/分钟，观察真实客户端与共享 NAT 后调整；另加总体成本监控。规则与计费以实际套餐为准。

- 拒绝时优先返回 429（适用时带 `Retry-After`），不使用 CAPTCHA 阻断合法 MCP。
- 不把 serverless 进程内计数器当作全局限流。
- 若套餐不支持必要防护，记录 `BLOCKED`，选择可用托管限制或调整套餐；不为公共只读站自建 Redis。
- 配置 `WIKI_MCP_ENABLED=false` 可临时停用 MCP 路由；静态 HTML/Markdown/LLMS 继续服务。

未实际配置前，A36 保持 `BLOCKED`。

## 8. 回滚

1. 在 Vercel 找到上一正常 deployment。
2. 使用 Vercel 控制台或 CLI 回滚到该 deployment。
3. 回读网页、Markdown、原始文件、manifest 与 MCP，确认全部恢复到旧 `snapshot_id`。
4. 记录回滚时间、来源 commit、部署 ID 与回读结果。
5. 不修改源项目、不伪造知识版本；旧快照是不可变发布证据。

## 9. 成本与观测

每次部署记录：

- 构建耗时
- 函数包大小
- 冷/暖搜索与 MCP 延迟
- 缓存命中与错误率
- WAF 规则与命中
- 带宽/函数/构建额度使用

超出预算时优先分项目构建索引、减少加载或调整缓存，不引入外部数据库。性能目标需以真实基线校正，不得把计划值写成已测结果。
