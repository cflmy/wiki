---
title: 维护公开协议和工具集成
description: 从稳定协议身份和命名能力定位权威合同，并验证真实消费者及失败路径。
doc_id: marqdo/developers/protocols
project: marqdo
status: current
owner: wiki-maintainers
---

# @knowledge 维护公开协议和工具集成

## 从边界找到现行合同

以下固定链接指向 CLI `3.1.1-beta.3` 的公共源码，用于核对该发行的合同和示例。处理其他候选时从该候选的责任仓提交读取对应规范。

| 工作范围 | 合同入口 |
| --- | --- |
| 静态分析、源码范围、引用与函数节点 | [Analysis](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/spec/analysis.md) |
| 运行观察、结果与终态 | [Observation](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/spec/observation.md) |
| 外部 Tool 的 manifest 与运行入口 | [CLI Tool](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/spec/cli-tool.md) |
| 稳定身份、命名能力和兼容变更 | [协议演进](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/spec/protocol-evolution.md) |
| 失败原因、稳定码与可操作恢复 | [诊断规范](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/spec/diagnostics.md) |

## 用真实消费者验证接口变化

1. 运行 `marqdo inspect --environment --json` 核对已安装环境所报告的身份和命名能力，并用 `marqdo --version` 单独记录制品版本。按现行合同验证数据形状、挂载点与能力要求。
2. 对照协议演进规范判断变更是内部实现、兼容扩展、能力合同替换还是核心破坏。记录实际生产者、消费者、候选提交、制品身份及需要维护的语义。
3. 使用现行基线消费者完成真实任务，覆盖受影响的缺失能力、未知关键能力、无效输入或受限预算。保留机器输出、退出状态、实际失败位置以及按建议修正后的复跑结果。

参见 [Wiki 协议与可操作诊断导读](../guide/protocols.mq.md)及[工具、标准库与扩展](../guide/tools-and-extensions.mq.md)。
