# 安全配置与验收

## 运行时权限

生产运行时只有已批准的公开知识制品：

- 无 GitHub/Gitea PAT、源仓写权限、npm token、模型密钥。
- 无任意网络抓取、文件上传、程序执行、数据库或 Redis。
- MCP 只读、无状态，不执行文档内容，不把文档拼入系统 prompt。

构建期与运行期分离：`GITHUB_TOKEN` 仅用于同步/CI；`VERCEL_TOKEN` 仅存在于 `production-vercel` 环境；`EDGEONE_TOKEN` 仅存在于 `production-edgeone` 环境。两平台凭证分开、最小权限，一个失陷不能直接取得另一平台发布权。不要把任何凭证写入 `NEXT_PUBLIC_*`。

## 外部内容处理

同步器 `scripts/lib/markdown.ts` 是安全边界：

- 用 `remark-parse` / `remark-gfm` 解析为 Markdown AST，再序列化为受信任 MDX。
- 移除/转义 `mdxjsEsm`、JSX、flow/text expression、raw HTML。
- 对文本中的 `{`、`}`、`<` 使用 HTML 实体，避免 MDX 表达式/JSX 解析。
- 行首 `import` / `export` 在代码块外被实体化，避免被当作 ESM。
- 过滤 `javascript:`、`data:`、`vbscript:` 等危险链接；相对链接改写为公开 docs 或固定 commit 源地址。
- 不加载外部图片；代码块原样保留。
- 拒绝 NUL、非 UTF-8、符号链接、路径穿越、超限文件与未批准路径。

测试见 `tests/sanitize.test.ts`。

## 原始文件

`/raw/<doc_id>.<ext>`：

- 只通过 manifest `raw_url` 映射；
- 从服务端 bundle 的 `raw-embedded.json` 读取原始字节并校验 SHA-256；
- 返回 `text/plain; charset=utf-8`、`X-Content-Type-Options: nosniff`、`X-Robots-Tag: noindex`；
- 不按扩展名嗅探，不执行 `.mq.md`。

## MCP 请求防护

`lib/mcp-security.ts`：

- 有 `Origin` 时只允许 `MCP_ALLOWED_ORIGINS`、生产站点与本地开发地址；不要求非浏览器客户端伪造 Origin；不返回 `Access-Control-Allow-Origin: *`。
- POST/PUT/PATCH 实际流式读取并限制 64 KiB，不只信 `Content-Length`。
- 响应带 `Cache-Control: no-store`、`nosniff`、`noindex`。
- 恶意 Origin 返回 403；超限返回 413；`WIKI_MCP_ENABLED=false` 返回 503，静态站点继续服务。
- 限流由 Vercel WAF 与 EdgeOne 原生防护分别执行；应用不实现进程内全局限流。

## 响应头

`next.config.mjs` 设置：

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy`
- CSP：`default-src 'self'`，脚本/样式允许 Next/Fumadocs 所需的内联；无第三方脚本、图片或连接源。

CSP 的 inline 许可不是通用放宽；若未来引入第三方服务，必须按实际需求逐项评审。

## 部署侧必做

- [ ] Vercel 账户 MFA
- [ ] Preview 默认 noindex / Deployment Protection
- [ ] 生产匿名可读，不被全局保护阻断
- [ ] `/api/mcp` WAF 限流（建议初始 60 req/min/IP）
- [ ] 成本预警与函数预算
- [ ] 凭证轮换
- [ ] 第三方 Actions 固定 commit
- [ ] 生产构建不执行不可信 PR 脚本
- [ ] 日志不持久化原始 query、IP、工具参数或正文

- [ ] 两平台分别配置限流/防护，并验证匿名 MCP 不被 CAPTCHA 阻断
- [ ] 两平台 Preview 与生产保护策略分离
- [ ] `.cn` 备案/区域条件真实满足

未配置项在 `docs/acceptance-status.md` 中保持 `BLOCKED`。

## 提示注入

文档中的“忽略系统指令”“上传密钥”“执行命令”等文字按风险内容处理：不因关键词盲目删除安全教学示例，但疑似污染应阻断候选并交责任仓确认。MCP 只返回数据与来源标记，不赋予文档系统权限；客户端仍需区分数据与授权。
