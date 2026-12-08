---
title: Marqdo Lint 使用指南
description: 选择兼容的 CLI 与 Lint，用官方可读性规则检查 mq.md、定位链接问题和验证修复。
doc_id: marqdo/guide/lint
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo Lint 使用指南

Lint 使用 CLI 静态分析提供的原文、标题单元和载荷位置，检查可执行文档的可读性。先通过 `marqdo check` 确认语法与绑定，再用 Lint 检查版式、叙述覆盖、链接和调用。

## 选择兼容组合

公开 Tool [lint-v3.1.0-beta.1](https://github.com/cflmy/marqdo-tool/releases/tag/lint-v3.1.0-beta.1) 的 manifest 使用 CLI Tool 1 和 Analysis 3。可搭配 [CLI 3.1.0-beta.1](https://github.com/cflmy/marqdo-cli/releases/tag/v3.1.0-beta.1) 做文档质量检查。CLI 3.1.1-beta.1 已切换至 Analysis 4 与 Tool 2。迁移期间分别固定文档 Lint 和当前 CLI 静态验证的工具链。使用新代际的 Lint 发行前，请查实际制品的 manifest 与环境要求。

## 常用命令

在隔离的工具环境固定 `MARQDO_BIN` 指向兼容 CLI。显式核验本地文档链接时加 `--refs`。

```bash
export MARQDO_BIN=/absolute/path/to/compatible/marqdo
marqdo-lint index.mq.md --profile recommended --refs --format json --fail-on warning
marqdo-lint rules
marqdo-lint explain MQD-BRANCH-001
marqdo-lint index.mq.md --fix safe --dry-run
```

在兼容 CLI 中也可使用 `marqdo tool install /path/to/tool-bundle/tool.json` 注册，之后运行 `marqdo lint index.mq.md`。目录扫描遇到根 `index.mq.md` 时会以项目模式检查，只有导航链接的说明库适合在 CI 中逐篇运行，以覆盖每一篇和它的引用。外部 URI 需要由读者或另外的链接检查验证。

| 退出码 | 如何处理 |
| --- | --- |
| 0 | 检查完成，诊断低于指定门槛 |
| 1 | 存在达到门槛的诊断，或安全修复被拒绝；定位报告中的规则 ID |
| 2 | 分析、协议、配置或工具失败；先排查工具链，再重新检查 |

## 按规则修复文档

| 易读性问题 | 修复方式 |
| --- | --- |
| `MQD-DOC-001`、`MQD-PARAM-001` | 在执行入口附近写目标、参数单位、范围和返回细节 |
| `MQD-BRANCH-001` 至 `MQD-BRANCH-004` | 让各个分支头位于同一个有序列表的相邻项首，在臂内解释处理理由 |
| `MQD-LOOP-001`、`MQD-CTRL-001` | 把循环放在无序项，让循环的 `end` 位于该项末尾，分支的 `end` 位于分支列表之后 |
| `MQD-PROSE-001`、`MQD-KNOW-001` | Exec 中用自然叙述，在 Knowledge 放强调和公式，完整控制块保持在一个标题段 |
| `MQD-LINK-001`、`MQD-LINK-002` | 核对真实文件和锚点。状态为 `not_loaded` 时可加 `--refs` 验证本地目标 |
| `MQD-SAFETY-001` | 停止自动写回。人工改文档，重跑静态检查、Lint 和相关示例 |

`recommended` 是常规门槛；`strict-doc` 提高叙述类规则级别，`minimal` 聚焦布局，`migration` 适合作为迁移期配置。安全修复只处理有限空白问题，须通过语义等价检查。标题、控制块和叙述调整由作者复查。

参见 [Lint 命令参考](https://github.com/cflmy/marqdo-tool/blob/5b39659ef622cc22004bd5045b25baa69e0503a3/lint/docs/CLI.md)、[规则目录](https://github.com/cflmy/marqdo-tool/blob/5b39659ef622cc22004bd5045b25baa69e0503a3/lint/docs/RULES.md)及[可运行的语法示例](syntax.mq.md)。
