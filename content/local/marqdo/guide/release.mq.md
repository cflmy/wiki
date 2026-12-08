---
title: Marqdo 发行操作手册
description: 维护者从范围确认和冻结候选，到官方发布、制品回读、镜像、官网投影和撤回的操作指南。
doc_id: marqdo/guide/release
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 发行操作手册

适用于维护者为一个已批准的组件和范围准备发行。根发行政策及各责任仓固定工作流决定门禁和参数。下面的代码围栏为阅读资料，终端派发须获得本次操作授权。

## 确认范围与冻结候选

1. 在责任工单记录组件 ID、版本、渠道、平台、制品角色、实际依赖、能力范围与批准人。兼容且无变化的上游制品可直接复用。
2. 用内部权威提交和公开投影建立映射。检查公开仓 `SOURCE_MAP.json`、候选 tag、公开 SHA、工作流固定根 SHA、工具链锁、各输入资产的精确 URL 和 SHA-256。
3. 核对候选的 release note、安装与迁移路径、撤回和回退方案。共用 ABI、安全或数据风险应先确定影响范围；适用的必需门禁须有真实成功证据。
4. Beta 执行适用 B0/B1，独立按目标验收。RC 冻结源码、资产和承诺范围，下游可先消费已冻结的候选字节。Stable 补齐正式支持的平台、strict VM、固定性能节点、包签名或公证、外部环境、真实反馈与维护承诺。LTS 是另行证明的 Stable 维护承诺。
5. 分别记录官方候选、组件发行、镜像、下游验收和根推荐。CLI 只受本组件门禁约束；Std Bundle 纯装配独立，运行兼容声明需要固定 CLI。只等待实际 `requires`，用 `checks_with` 安排协同回归。

已发布 tag 和资产保持不可变。同一源码可在合约允许时追加缺失的平台或角色，已经存在的字节须保持一致。改变源码或资产内容时创建新版本。

## 选择并派发真实工作流

| 范围 | 所在仓与入口 | 输入与结果 |
| --- | --- | --- |
| CLI 与同源 Worker | `cflmy/marqdo-cli` 的 `release.yml` | `version`、`target`、`publish`。目标分别为 `x86_64-unknown-linux-gnu`、`x86_64-pc-windows-msvc`、`aarch64-apple-darwin`。发行 tag 为 `v<version>` |
| Std Bundle | `cflmy/marqdo-std` 的 `stdlib-release.yml` | `version` 与根固定的 Bundle 配置一致，另有 `publish`。候选 artifact 为 `stdlib-bundle`，tag 为 `stdlib-v<version>` |
| Std、Tool、Ext 叶 | 对应公开领域仓的 `release.yml` | `component`、`version`、`publish`，按计划提供 `cli_url`、`cli_sha256`、`bundle_url`、`bundle_sha256`。tag 为 `<component>-v<version>` |
| MQDH 桌面 | `cflmy/marqdo-app` 的 `mqdh-release.yml` | `version`、`publish`。用相同 App SHA 跑原生矩阵，tag 为 `mqdh-v<version>` |
| Gitee 镜像 | `cflmy/marqdo` 的 `mirror.yml` | 已公开发行仓短名 `repo` 与已核验的 `tag` |
| 根对账 | `cflmy/marqdo` 的 `reconcile.yml` | 无输入，读取公共事实，下载 `reconcile-report` |
| 接受记录投影 | `cflmy/marqdo` 的 `project-release.yml` | `records` 为当前候选根提交中已接受记录路径的 JSON 数组。可复用入口可显式传 `out`，并上传 `public-index` |

核对冻结 ref 上的 YAML，而后生成明确输入。以下是 CLI 候选的一次派发。在已授权终端设置本次的 `CANDIDATE_REF`、`SOURCE_SHA`、`VERSION` 和 `TARGET`；候选 ref 使用维护者已固定的 tag。每个 CLI 目标单独跟踪。批准生产派发并确认下文的晋升条件后，才把相应的 `publish` 设置为 `true`。

```bash
set -euo pipefail
REPO=cflmy/marqdo-cli
WORKFLOW=release.yml
INPUTS=$(jq -nc --arg v "$VERSION" --arg t "$TARGET" \
  '{version:$v,target:$t,publish:false}')

test "$(gh api "repos/$REPO/commits/$CANDIDATE_REF" --jq .sha)" = "$SOURCE_SHA"
workflow_id=$(gh api "repos/$REPO/actions/workflows/$WORKFLOW" --jq .id)
jq -n --arg ref "$CANDIDATE_REF" --argjson inputs "$INPUTS" \
  '{ref:$ref,inputs:$inputs}' > dispatch-request.json
gh api --method POST -H 'X-GitHub-Api-Version: 2026-03-10' \
  "repos/$REPO/actions/workflows/$WORKFLOW/dispatches" \
  --input dispatch-request.json > dispatch-receipt.json
RUN_ID=$(jq -er '.workflow_run_id | select(type == "number" and . > 0)' dispatch-receipt.json)
gh api "repos/$REPO/actions/runs/$RUN_ID" | jq -e --arg sha "$SOURCE_SHA" \
  --arg repo "$REPO" --argjson wf "$workflow_id" \
  '.head_sha == $sha and .repository.full_name == $repo and .workflow_id == $wf and .event == "workflow_dispatch"'
gh run watch "$RUN_ID" --repo "$REPO" --exit-status
```

各目标使用独立工作目录保存输入、响应及工作流 ID、run ID、attempt 和链接。运行暂不可见时有限重试读取。派发响应缺 ID、网络断开或终端等待超时时，先按仓、ref、SHA、工作流和该次操作时间对账，确认状态再重试。等待中断不代表远程任务已取消。需要人工审批时保留 run 链接，由维护者检查冻结计划及证据。

其他入口沿用上面从校验 ref 到等待 run 的步骤，先按本次批准范围替换 `REPO`、`WORKFLOW` 和 `INPUTS`。例如 Std Bundle 和 MQDH 桌面候选各用 `jq -nc --arg v "$VERSION" '{version:$v,publish:false}'`。Std、Tool、Ext 叶候选使用如下输入。未使用的依赖变量设为空字符串，不能用任意地址占位。

```bash
INPUTS=$(jq -nc --arg c "$COMPONENT" --arg v "$VERSION" \
  --arg u "$CLI_URL" --arg s "$CLI_SHA256" \
  --arg bu "$BUNDLE_URL" --arg bs "$BUNDLE_SHA256" \
  '{component:$c,version:$v,cli_url:$u,cli_sha256:$s,bundle_url:$bu,bundle_sha256:$bs,publish:false}')
```

## 验证候选与批准晋升

- **CLI** 在目标原生环境校验 CLI 与 Worker 同源同目录，检查冷安装、启动、代表性执行、权限负例和限制。Windows 对应 ZIP，Linux/macOS 对应 tar.gz。发现独立目标失败时，在确认无共享缺陷后继续合格目标。
- **Std Bundle** 下载同一 run 的 `stdlib-bundle`，核对冻结叶提交、版本和归档。声明兼容范围时用该字节与固定 CLI 做安装和运行验收。装配工作流在一次新派发中会重新构建，晋升时须证明已验收字节与正式候选绑定。
- **Std、Tool、Ext 叶** 先检查 catalog、实际构建计划和依赖。无 Bundle 依赖时其 URL 与摘要均留空。按角色验证真实平台归档或平台无关制品、摘要、安装与负例。描述文件只是配套元数据。
- **MQDH** 公共桌面工作流构建 Linux、Windows、macOS，复用根的原生 job 和受保护的发布 job。发布前按本次批准范围逐目标核对安装、托管归档、Node、签名或公证，以及更新恢复证据。应用与 npm 关系见 [MQDH 指南](mqdh.mq.md)。
- **npm** 优先复用 `@cflmy/mqdh` 和责任仓确认的入口。正式发包来自已批准的受保护 CI，使用已核验的精确 tarball 和渠道 dist-tag。核对包名、版本、依赖闭包、冷安装、工作台和 registry integrity。Beta/RC 的渠道操作按批准范围处理。若官方 CI 尚无法证明 tarball 和候选的绑定，记录 `BLOCKED`。

正式发布 job 使用 `official-release`。优先在同一受保护运行中验证和发布同一组字节，或由明确支持冻结候选晋升的工作流读取已验收 artifact。两次派发的成功日志无法单独证明制品一致。若现行入口硬编码 prerelease、缺少正式门禁或无法从候选绑定晋升，补齐责任 workflow 后再批准相应渠道。

## 匿名回读与镜像

先从冻结证据取得 `TAG`、`ASSET`、`EXPECTED_SIZE`、`EXPECTED_SHA256` 和 `SOURCE_SHA`。在空临时目录读取精确 tag 和资产，检查 GitHub 发行状态、渠道、平台和文件名。以下命令以可信工作流给出的普通文件名为输入。

```bash
test "$(gh api "repos/$REPO/commits/$TAG" --jq .sha)" = "$SOURCE_SHA"
gh release view "$TAG" --repo "$REPO" --json tagName,isDraft,isPrerelease,assets
curl --fail --location --output "$ASSET" "https://github.com/$REPO/releases/download/$TAG/$ASSET"
test "$(wc -c < "$ASSET")" -eq "$EXPECTED_SIZE"
printf '%s  %s\n' "$EXPECTED_SHA256" "$ASSET" | sha256sum -c -
```

核对 `release-evidence.json`、同源归档身份、run/job 和实际 checkout 证据。发布完成以公开字节回读为准。凭据只留在可信终端或官方受保护环境。匿名下载代理仅作传输备选，摘要仍来自可信发行证据。

镜像时保留原始发行仓短名和 tag，使用已固定的根仓 ref/SHA 派发 `mirror.yml`。下载该 run 的 `mirror-report`，逐资产核对 `mirrored`、`skipped_size_limit`、`conflicts` 和匿名下载的大小与 SHA-256。补发可按同一 tag 增量镜像。对象存储或分卷须记录不可变路径、完整性、重组方式和回读。镜像失败单独重试，原始 Release 的状态由其自身证据决定。

## 根接受、官网发布与恢复

1. 对账原始发行及镜像。根公开索引可先纳入已回读的独立发行事实，状态为 `pending`。使用根已有投影脚本生成增量与快照，沿用已核验的上一个公开快照。
2. 推荐组合须核对根递归 gitlink、组件及 Bundle 的精确来源，完成实际产品、平台和能力范围的集成验收。以现有 `docs/release-acceptance/` 记录审阅决定、支持范围、延期和回退。
3. 由根流程生成不可变快照和 `current.json` 指针。冻结的 `project-release.yml` 可复用入口有 `out` 默认值，手动入口没有定义 `out` 输入。手动使用前核对输出合同；缺少可靠入口时，由责任仓在受控 CI 中调用既有 `scripts/project-release.py`，显式传入接受记录和输出目录。按官网现行发布流程同步部署指针与对应快照，匿名核对指针、快照摘要、平台入口和原始下载。Wiki 同步使用自身的固定来源与构建门禁。
4. 已公开资产异常时停止推荐和使用受影响范围，按根政策记录撤回、失效原因与替代版本。若集成组合需要回退，用新的根提交恢复上一组已验收 gitlink，再走现有数据投影与发布流程。保留失败历史和已发布制品身份。

每个目标记录组件、版本、渠道、范围、内部与公开 SHA、候选及发布 run、资产名/大小/SHA-256、原始与镜像回读、根接受、官网指针，以及 `BLOCKED` 或 `UNVERIFIED` 的原因和复核条件。2026-12-08 的 CLI Beta 案例可对照 [原始发行](https://github.com/cflmy/marqdo-cli/releases/tag/v3.1.1-beta.1)、[发布 run](https://github.com/cflmy/marqdo-cli/actions/runs/48000798054)、[镜像 run](https://github.com/cflmy/marqdo/actions/runs/48001309735)及[公开发行快照](https://marqdo.com/data/snapshots/4ad06edfb5803acce1bf2306b373f5de8920c8ec91b416ec70e223b1914f8b3f.json)。该版本发布范围为 Linux x86_64，官网独立发行状态为 `pending`。

## 固定工作流与政策

- [根发行政策](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/RELEASE-POLICY.md)、[根开发流程](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/DEVELOPMENT.md)、[CLI 发行合同](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/docs/releasing.md)。
- [CLI](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/.github/workflows/release.yml)、[Std Bundle](https://github.com/cflmy/marqdo-std/blob/32e25bc44aed2e25560d4c6e8acf00d3185f47ff/.github/workflows/stdlib-release.yml)、[Std 叶](https://github.com/cflmy/marqdo-std/blob/32e25bc44aed2e25560d4c6e8acf00d3185f47ff/.github/workflows/release.yml)。
- [Tool](https://github.com/cflmy/marqdo-tool/blob/5b39659ef622cc22004bd5045b25baa69e0503a3/.github/workflows/release.yml)、[Ext](https://github.com/cflmy/marqdo-ext/blob/e4cf76631eeb75bdac1ca897aabde3bae7bfc0e2/.github/workflows/release.yml)、[MQDH](https://github.com/cflmy/marqdo-app/blob/419f7d2de63434b22b02ee602d9229438b338636/.github/workflows/mqdh-release.yml)。
- [镜像](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/.github/workflows/mirror.yml)、[对账](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/.github/workflows/reconcile.yml)、[公开数据投影](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/.github/workflows/project-release.yml)、[GitHub 派发 API](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event)。
