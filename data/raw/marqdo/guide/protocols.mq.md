---
title: Marqdo 公共协议与可操作诊断
description: 为工具作者说明 Analysis、Observation、环境能力、CLI Tool 兼容性和错误恢复。
doc_id: marqdo/guide/protocols
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 公共协议与可操作诊断

## 先读取环境能力

产品版本锁定某次发行。协议代际标识不兼容的核心变化，命名能力表示可独立消费的特性。工具安装和机器集成以 `marqdo inspect --environment --json` 的真实报告为准。

| 边界 | CLI 3.1.1-beta.1 | 消费入口 |
| --- | --- | --- |
| Analysis | 4 | `marqdo check FILE --emit analysis.json` |
| Observation | 2 | `run` 或 `call` 的 `--observation-file`，或受支持的机器输出 |
| CLI Tool manifest | 2 | `tool.json` 的 `schema_version` 与 `requires` |
| 环境报告 | 2 | `marqdo inspect --environment --json` |
| 诊断对象 | 1 | Analysis diagnostics、CLI 机器输出或 Observation 失败事件 |

Tool manifest 的 `requires.api_revision` 是分发接口代际。它与 manifest 的 `schema_version` 分开。按实际需要声明协议代际及排序、去重后的能力。旧消费者应通过各自明确的兼容组合复现。切换到新合同需要重新构建消费者、验证 manifest 与负例，再独立发版。

## 静态分析和运行事件怎样关联

1. 以固定的 CLI 和项目依赖准备文档，用 Analysis 读取入口、模块原文、Markdown AST、标题作用域、引用、调用与诊断。
2. 必须执行时，使用同一准备条件运行并保存 Observation。消费方核对 Observation 绑定的 Analysis 摘要，再使用事件中的位置。
3. 源码定位使用原文的 UTF-8 半开字节区间。编辑器按自身的列号约定转换，直接用 Unicode 字符计数会偏移。
4. 阅读未加载文件链接时显式开启引用检查。引用扩展会改变 Analysis 字节，运行事件应与同一执行准备路径生成的制品匹配。

运行中的文档读取由 `document.outline` 和 `document.read` 提供，范围为入口及显式导入的已加载模块。返回源码切片时可校验 `expected_digest`。缺少模块或单元、摘要失效与超限都有结构化失败；阅读能力不会加载新文件或执行文档内容。

## 独立演进与错误处理

核心解码器严格校验代际和必需字段。扩展只在允许的位置使用有界的 `{critical,data}` 元素。未知且非关键的扩展可跳过。遇到未知关键扩展，消费方应拒绝相关操作并报告能力身份。

`marqdo.diagnostic.guidance` 是可选的非关键能力。保留诊断的原始稳定码、失败状态、位置与因果；存在 guidance 时再展示原因、期望与实际、修复候选或重试安全信息。对命令展示实际 argv 参数，对源码修复核对绑定摘要。建议需要人工或调用方的明确授权，未知副作用的调用停在诊断处。

合同见 [协议演进](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/protocol-evolution.md)、[诊断](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/diagnostics.md)、[文档读取](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/document-access.md)及 [CLI Tool](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/cli-tool.md)。产品状态查 [CLI 发行记录](https://github.com/cflmy/marqdo-cli/releases/tag/v3.1.1-beta.1)及消费方自己的发行记录。
