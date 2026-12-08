# 双平台部署、回读与回滚

本文件是双站操作手册，不是已完成部署的声明。当前仓库没有 Vercel/EdgeOne 账户授权、项目绑定或 DNS 权限，因此生产 URL、域名、HTTPS、Preview 保护、WAF 与真实双站回读均标记为 **BLOCKED**。

## 0. 平台与域名

| 配置项 | 全球主站 | 国内站 |
| --- | --- | --- |
| 生产域名 | `https://wiki.cflmy.com` | `https://wiki.cflmy.cn` |
| 平台 | Vercel | EdgeOne Makers |
| CDN | Vercel 原生 | EdgeOne 原生 |
| MCP | `https://wiki.cflmy.com/api/mcp` | `https://wiki.cflmy.cn/api/mcp` |
| canonical | 自指 | 指向 `.com` 等价页面；主域尚未对齐时可设 `NEXT_PUBLIC_CANONICAL_SELF=true` |
| 构建环境 | `NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.com`、`NEXT_PUBLIC_SITE_KIND=global` | `NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.cn`、`NEXT_PUBLIC_SITE_KIND=domestic` |

两站都从同一个固定 Wiki commit、同一个 lockfile、同一组来源 commit 和同一个 `snapshot_id` 构建。两站独立晋升；不允许平台各自同步上游，也不允许用 `CNAME` 把 `.cn` 回源到 Vercel 作为最终部署。

## 1. 前置条件（账户所有者）

- [ ] 确认两个域名归属；不得在未配置 DNS 时声称已上线。
- [ ] Vercel：创建/导入 `cflmy/wiki` 项目，框架 Next.js；确认套餐、函数/带宽/构建额度、WAF 计费。
- [ ] EdgeOne Makers：创建项目，选择包含大陆的加速区域；确认 `.cn` 备案/资质与套餐、函数/构建额度、WAF 计费。
- [ ] 两平台分别配置环境变量 `NEXT_PUBLIC_SITE_URL`、`NEXT_PUBLIC_SITE_KIND`、`WIKI_ALLOW_INDEXING`（生产）与 `MCP_ALLOWED_ORIGINS`（如需浏览器 Origin）。
- [ ] 启用 MFA；Vercel/EdgeOne 发布凭证分开存放，最小权限。
- [ ] 每个平台只选择一种生产晋升路径，不能同时启用会绕过共享门禁的 Git 自动发布和 CI 发布。
- [ ] Preview 使用独立平台 URL，不收录，不占用生产域名。

## 2. 共享候选与质量门禁

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm sync --from-lock
pnpm lint
pnpm typecheck
pnpm test
pnpm verify:snapshot
pnpm build
```

生产候选必须记录：

- Wiki Git commit
- `data/snapshot/sources.lock.json` 的来源 commit
- `data/snapshot/manifest.json` 的 `snapshot_id`
- Node/pnpm 版本与 lockfile 摘要
- 两平台实际部署 ID 与回读证据

`snapshot_id` 不随站点域名、部署时间或平台区域变化。应用代码/锁变化时，即使知识内容相同，候选仍应重新构建并验证。

## 2.1 GitHub Actions 环境与凭证

`deploy.yml` 使用两个受保护 environment；不要把凭证放在仓库变量或公开日志：

| 名称 | 类型 | 作用 |
| --- | --- | --- |
| `production-vercel` | environment | Vercel 晋升；仅此环境可读 `VERCEL_*` |
| `production-edgeone` | environment | EdgeOne 晋升；仅此环境可读 `EDGEONE_*` |
| `VERCEL_TOKEN` | secret | Vercel CLI/部署 |
| `VERCEL_ORG_ID` | secret | Vercel 项目组织 |
| `VERCEL_PROJECT_ID` | secret | Vercel 项目 |
| `EDGEONE_TOKEN` | secret | EdgeOne CLI API Token |
| `EDGEONE_PROJECT_NAME` | variable（可选，默认 `cflmy-wiki`） | EdgeOne 项目名 |

两平台凭证分开、最小权限；生产 runtime 不读取任何一项。Preview 不使用生产写凭证。

## 3. 全球站：Vercel

```bash
export NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.com
export NEXT_PUBLIC_SITE_KIND=global
pnpm build

npx --yes vercel@68.7.0 pull --yes --environment=production
npx --yes vercel@68.7.0 build --prod
npx --yes vercel@68.7.0 deploy --prebuilt --prod
```

要求：

- 使用 Vercel 原生 CDN/DNS，不叠加 Cloudflare/EdgeOne 等反代。
- 只修改 `wiki.cflmy.com` 子域，不触碰根域、邮件或其他 DNS 记录。
- 证书由 Vercel 管理；HTTP 规范化到 HTTPS。
- 生产匿名读取，不被登录、CAPTCHA 或全局 Deployment Protection 阻断。
- Preview 默认 `noindex`。

## 4. 国内站：EdgeOne Makers

`edgeone.json` 已声明：

- `installCommand`：`npm install --global pnpm@12.26.0 && pnpm install --frozen-lockfile`
- `buildCommand` 使用 `NODE_OPTIONS=--experimental-require-module pnpm build --webpack`。在 EdgeOne Preview 验证生成的 Proxy 可正常加载。
- `nodeVersion`：`22.21.1`
- `pnpm-workspace.yaml` 的 `publicHoistPattern: ['*']` 与 `.npmrc` 的 `public-hoist-pattern[]=*`：满足 EdgeOne OpenNext 插件对根 `node_modules` 的要求。
- 原始文件通过 `data/snapshot/raw-embedded.json` 进入函数 bundle；已移除 `outputFileTracingIncludes` 对 `data/` 静态文件的追踪，避免 OpenNext `onBuild` 对 traced 静态资源执行 unlink 时出现 ENOENT。
- `.md`、`.txt` 的 EdgeOne rewrites（EdgeOne 不支持 Next.js 内置 rewrites）
- 根 `/docs.md` 由共用静态路由提供，可直接匿名读取。

```bash
export NEXT_PUBLIC_SITE_URL=https://wiki.cflmy.cn
export NEXT_PUBLIC_SITE_KIND=domestic
pnpm build --webpack

npm install --global edgeone@1.7.8
edgeone makers deploy -n cflmy-wiki -t "$EDGEONE_TOKEN" -e production --site china
```

要求：

- 直接绑定 EdgeOne Makers，不回源 `.com`，不以 CNAME 指向 Vercel 作为最终部署。
- `.cn` 后缀不证明备案；包含大陆的加速区域需按平台要求完成备案等条件。
- 验证 `/docs/<doc_id>.md`、`/raw/...`、项目 LLMS 不被 EdgeOne rewrite/SPA fallback 破坏。
- 验证 `/api/mcp` 的 Route Handler、流式响应、`no-store`、Origin 和函数限制。
- 若 EdgeOne 组合失败，定位真实不兼容并记录最小修复或 `BLOCKED`；Vercel 合格发布可继续，不宣称双站完成。

## 5. 回读

单站：

```bash
pnpm verify:sites https://wiki.cflmy.com --expected-snapshot=<id>
pnpm verify:sites https://wiki.cflmy.cn --expected-snapshot=<id> --site-origin=https://wiki.cflmy.cn
```

双站：

```bash
pnpm verify:sites https://wiki.cflmy.com https://wiki.cflmy.cn --expected-snapshot=<id>
```

`verify-sites` 检查：

- 首页、全部文档 HTML、派生 Markdown、raw 字节与 SHA-256；
- canonical（`.cn` 指向 `.com`）；
- 根/项目 LLMS 的格式、索引策略、本站链接与实际文档响应；
- sitemap/robots 使用本站 origin；
- 真实 MCP 初始化、工具发现、目录、检索、读取、来源和未知 ID；
- 两站 `snapshot_id` 是否一致。

本地构建时若用 `http://127.0.0.1` 访问但构建 env 是生产 origin，可加：

```bash
pnpm verify:sites http://127.0.0.1:3212 --site-origin=https://wiki.cflmy.cn
```

## 6. 双站状态

| `.com` | `.cn` | 判定 | 行动 |
| --- | --- | --- | --- |
| B verified | B verified | `in_sync` | 可宣称双站发布成功 |
| B verified | A verified | `lagging` | 保留 B；重试 `.cn` 的 B |
| A verified | B verified | `lagging` | 保留 B；重试 `.com` 的 B |
| B verified | B MCP failed | `degraded` | 国内候选暂停/回退，全球正常 |
| A verified | 未部署/未验证 | `unverified` | 国内上线任务未完成 |
| 同 snapshot、不同应用 commit | 两边可用 | 知识一致、制品不同 | 不能标“完全同步” |

不得把不同快照的片段拼成一份规范；客户端需要严格一致时显式选定同一 `snapshot_id`。

## 7. 缓存、安全与资源

- 哈希静态资源使用平台长缓存。
- HTML/固定路径 Markdown/LLMS/manifest 按部署切换失效或有界 TTL。
- `/api/mcp` 必须 `no-store`，不能被 CDN/静态兜底缓存；两站分别验证。
- 原始固定摘要文件可长期缓存；固定 `doc_id` 可变路径需按快照策略。
- 两平台分别使用原生 WAF/限流；初始建议按 IP 60 请求/分钟，观察真实客户端后调整。
- 不用进程内计数器冒充全局限流；套餐不支持时记录 `BLOCKED`。
- `WIKI_MCP_ENABLED=false` 可停用本站 MCP；静态 HTML/Markdown/LLMS 继续服务。
- 两平台发布凭证分离；一个平台失陷不能直接取得另一平台发布权。

## 8. 回滚

1. 在对应平台找到上一正常部署（Vercel deployment / EdgeOne 已验证候选）。
2. 回退该站完整应用与绑定快照；不手工替换 HTML 或只回滚 MCP 数据。
3. 回读该站 HTML、Markdown、raw、LLMS、manifest 与 MCP，确认恢复旧 `snapshot_id`。
4. 另一站不因单站回退被无故重启或回退。
5. 记录平台、域名、候选 commit、旧/新 snapshot、部署 ID、时间和回读结果。
6. 若平台不支持即时回退，重新部署已保存、未篡改的 A 输入；禁止重新拉取当前 `main` 冒充历史候选。

## 9. 域名、TLS、SEO

- `.com` 在 Vercel 控制台添加 `wiki.cflmy.com`，按实际记录配置 DNS；证书由平台签发。
- `.cn` 在 EdgeOne 控制台添加 `wiki.cflmy.cn`，按实际记录配置 DNS/CNAME；完成备案/区域条件。
- `.com` HTML canonical 自指 `.com`；`.cn` 等价页面 canonical 指向 `.com`。
- 若 `.com` 尚未发布等价页面，`.cn` 必须临时设 `NEXT_PUBLIC_CANONICAL_SELF=true` 自指，并在主域对齐后恢复；回读用 `--self-canonical`。
- `.com` sitemap 只列 `.com`；`.cn` sitemap 列 `.cn` 本站 URL。不要把重复的 `.cn` sitemap 提交为 Google 另一套首选索引。
- Preview 不收录；生产 robots 不阻断合法 AI/搜索引擎。
- 搜索收录不承诺时间或排名。

## 10. 成本与证据

每次部署记录：

- 平台/环境/域名、部署 ID、构建身份
- 候选 Wiki commit、lock 摘要、来源 commit、`snapshot_id`
- 每次回读时间、测试命令、通过/失败项
- 函数包大小、冷/暖延迟、错误率、缓存命中
- WAF 规则、套餐额度、成本预警
- 上一可用部署与回退结果

证据保存在 GitHub Actions job summary/artifact，不新增监控后端或第二套状态数据库。未执行项保持 `UNVERIFIED`；无权限项保持 `BLOCKED`。
