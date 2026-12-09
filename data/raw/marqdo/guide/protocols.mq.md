---
title: Marqdo 公共协议与可操作诊断
description: 解读 Marqdo 的无版本号长期协议、命名能力、Tool 迁移与可操作诊断。
doc_id: marqdo/guide/protocols
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 公共协议与可操作诊断

## 长期协议采用稳定身份和命名能力

每个公开边界只有一套现行合同和一条校验路径。稳定协议身份由 `schema` 字段或所属对象的键表达。消费者识别协议身份，严格校验核心结构，再检查实际需要的命名能力。未知核心字段或核心事件类型会被拒绝。`schema_version`、`api_revision` 和 `generation` 已退役。产品 SemVer 仍用于锁定发行和依赖。Value Wire、插件 C ABI、Provider manifest、包锁文件和 Markdown profile 各自按其格式合同校验。

| 边界 | 稳定协议身份 | 消费入口 |
| --- | --- | --- |
| Analysis | `marqdo.analysis` | `marqdo check FILE --emit analysis.json` |
| Observation | `marqdo.observation` | `run` 或 `call` 的 `--observation-file`，或受支持的机器输出 |
| CLI Tool manifest | `marqdo.cli-tool` | `tool.json` 的 `requires.protocols` |
| 环境报告 | `marqdo.environment` | `marqdo inspect --environment --json` |
| 诊断对象 | `marqdo.diagnostic` | Analysis diagnostics、CLI 机器输出或 Observation 失败事件 |

## 查询并声明所需能力

`marqdo inspect --environment --json` 离线报告当前 CLI 实际提供的能力。`protocols` 中的公开能力条目以协议身份为键，值为 `{features}`。Tool 在 `requires.protocols` 中使用相同的协议身份，按字典序列出实际需要且不重复的能力。例如，下面是 `tool.json` 的要求片段。

```json
{
  "requires": {
    "protocols": {
      "marqdo.analysis": {
        "features": ["marqdo.analysis.document_ast"]
      },
      "marqdo.observation": {}
    }
  }
}
```

这里的 Tool 需要 Analysis 的文档 AST 能力和 Observation 核心。`"requires": {}` 表示没有协议依赖。缺少必需协议或能力时，CLI 在工具启动前拒绝并指出缺失的身份。能力报告用于匹配依赖，执行仍需满足各自的授权条件。

## 扩展如何演进

新增功能通过维护者定义的命名能力进入明确允许的 `extensions` 挂载点，例如 Analysis 顶层、公开诊断对象和 Observation 事件。扩展以能力身份为键，值为 `{critical, data}`。每项能力有唯一身份和责任方，例如 `marqdo.diagnostic.guidance`。重复键、无效结构和超出预算都应拒绝。对于通过结构校验的扩展，可跳过未知的非关键能力。遇到未知关键能力时，拒绝受影响的操作，并报告该能力身份和下一步。扩展不能改写核心结果、权限、源摘要或运行终态。

只有当所需语义无法通过命名能力表达时，才可提交 ADR 审批核心变更。获批后一次替换现行合同和校验路径，沿用无版本号规则。

## 迁移旧制品

现行校验器拒绝带旧协议版本字段的 Analysis、Observation 和环境报告。用支持无版本号合同的 CLI 重新生成制品，并迁移消费者的校验逻辑。旧 Tool manifest 会返回 `tool.manifest_retired_version`。按现行规范更新 `requires.protocols`，重建并重新安装 Tool。每个边界只解析现行合同，旧制品用原来固定的 CLI 和消费者组合复现。

CLI [3.1.1-beta.2 预发行](https://github.com/cflmy/marqdo-cli/releases/tag/v3.1.1-beta.2)已在 Linux x86_64 交付这套合同。Tool、Ext 和 MQDH 的兼容性以各自的制品和组合验收记录为准。

## 静态分析和运行事件怎样关联

1. 以固定的 CLI 和项目依赖准备文档，用 Analysis 读取入口、模块原文、Markdown AST、标题作用域、引用、调用与诊断。
2. 必须执行时，使用同一准备条件运行并保存 Observation。消费方核对 Observation 绑定的 Analysis 摘要，再使用事件中的位置。
3. 源码定位使用原文的 UTF-8 半开字节区间。编辑器按自身的列号约定转换，直接用 Unicode 字符计数会偏移。
4. 阅读未加载文件链接时显式开启引用检查。引用扩展会改变 Analysis 字节，运行事件应与同一执行准备路径生成的制品匹配。

运行中的文档读取由 `document.outline` 和 `document.read` 提供，范围为入口及显式导入的已加载模块。返回源码切片时可校验 `expected_digest`。缺少模块或单元、摘要失效与超限都有结构化失败；阅读能力不会加载新文件或执行文档内容。

## 可操作诊断

`marqdo.diagnostic.guidance` 是可选的非关键能力。保留诊断的原始稳定码、失败状态、位置与因果；存在 guidance 时再展示原因、期望与实际、修复候选或重试安全信息。对命令展示实际 argv 参数，对源码修复核对绑定摘要。建议需要人工或调用方的明确授权，未知副作用的调用停在诊断处。

以 Marqdo 责任仓的 [ADR-0077](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/docs/adr/0077-versionless-public-protocol.md)、[协议演进](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/spec/protocol-evolution.md)、[环境报告](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/spec/environment.md)、[CLI Tool](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/spec/cli-tool.md)、[诊断](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/spec/diagnostics.md)和[文档读取](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/spec/document-access.md)为准。
