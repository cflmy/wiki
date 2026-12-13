---
title: 编译、检索与核对项目知识
description: 用 Marqdo Knowledge 维护可重建的项目索引，按精确来源核对应答并定位源码。
doc_id: marqdo/users/knowledge
project: marqdo
status: current
owner: wiki-maintainers
---

# @knowledge 编译、检索与核对项目知识

## 编译文稿并查询实际任务

先用 `marqdo knowledge --version` 确认独立的 Knowledge Tool 可用。如果 CLI 未注册此命令，按 [Knowledge 独立发行](https://github.com/cflmy/marqdo-tool/releases/tag/knowledge-v3.1.1-beta.3)的制品说明选择匹配平台和 CLI 的归档，校验摘要后使用归档的 `tool.json` 注册。以下命令用 Knowledge `3.1.1-beta.3` 和 CLI `3.1.1-beta.3` 验证。

在[订单计价示例](quickstart.mq.md)的项目根执行：

```sh
marqdo knowledge compile . --json
marqdo knowledge check . --json
marqdo knowledge query '总价' --kind function --limit 5 --format json
marqdo knowledge query '加入包装费' --exact --slice document --format json
```

`compile` 从文稿建立 `.marqdo/knowledge.sqlite`，`check` 校验文稿和索引状态。第一条查询返回函数候选，精确切片定位包装费所在章节。查询输出的来源路径和范围用来读回原文，再与实际签名或实现核对。修改文稿后重新编译并重跑查询；派生数据库可重建，权威内容随文稿审核。

## 控制索引范围与歧义

在仓库根选择只包含任务所需内容的目录。需要长期维护排除表时，用 `marqdo knowledge compile . --exclude-from docs/knowledge.scope --json`，文件逐行填写根相对的排除 glob。把生成内容、镜像副本和本地构建产物留在日常范围之外。使用 `--exact` 遇到同名章节时，先做普通查询，再从 JSON 结果选择正确来源的规范身份。

本 Wiki 的编译命令 `pnpm knowledge:compile` 从同一发布文档清单生成本地索引并检查完整性。命令输出 `root`，将其传给 `marqdo knowledge query '智能体开发流程' --root <root>` 可检索本 Wiki 的编译结果。网站与只读 MCP 由发布快照提供在线发现和阅读。

参见[传统软件仓库中的知识编译与代码索引](../guide/repo-knowledge-indexing.mq.md)和[知识编译专题](../guide/knowledge-compilation.mq.md)。
