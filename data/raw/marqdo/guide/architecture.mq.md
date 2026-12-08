---
title: Marqdo 架构导读
description: 从 Markdown 到 IR 和求值，理解 Engine、Native Host、生态分层与公共源码投影。
doc_id: marqdo/guide/architecture
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 架构导读

## 一份文档经过哪些边界

| 阶段 | 责任 | 读者可观察的事实 |
| --- | --- | --- |
| Markdown 与前端 | `marqdo-markdown` 保留 Markdown AST，前端依据标题作用域提取载荷、绑定名称和签名 | 原始 Markdown、单元、引用和诊断 |
| 表达式与 IR | `marqdo-expression` 解析语句，`marqdo-ir` 表示可检查的操作、绑定和控制结构 | `check --emit` 输出 |
| 求值 | `marqdo-runtime` 使用统一的 Value、Memory 和 IR | `run` 与 `call` 的结果及 Observation |
| 副作用 | Engine 通过 `marqdo-host-contract` 约定访问边界，`marqdo-host` 实施能力、资源、系统适配和预算 | 授权拒绝、预算耗尽及运行事件 |
| 产品装配 | CLI 加载项目、解析命令、组装宿主与独立的同源 Worker | CLI 归档、机器输出、环境能力报告 |

Engine 和 Native Host 保持在 CLI 工作区。插件 ABI 是公共契约，SDK 在同一工作区消费该契约。Native Host 负责加载和受控运行，Worker 共用有界传输，各类扩展继续遵守自己的授权和协议。

分析结果、运行时文档读取与观察事件使用相同的已准备源码身份。外部消费者按 digest 匹配源字节和范围，再定位诊断或运行证据。详细见[协议与诊断](protocols.mq.md)。

## 生态层与职责

CLI 拥有语言核心与通用能力宿主。Std 提供通用低层能力；Ext 提供可选的领域能力；Tool 是消费公开边界的独立命令；App 使用已发布组件提供工作流和界面。Web 原型属于 Ext 的逻辑领域，设计模型解释和预览渲染分别由 Web Design 与 Web Preview 负责。需要项目应用时使用实际依赖装配。

| 关系 | 如何表达 | 何时使用 |
| --- | --- | --- |
| 治理树 | 目录清单、Git tree gitlink 与 `.gitmodules` | 定位责任仓和源 SHA，每个组件只有一个治理父级 |
| 构建和制品依赖 | `requires` 与实际包、Tool、Bundle 依赖 | 固定版本并按无环依赖闭包构建和发行 |
| 协同验收 | `checks_with` | 触发消费者回归，安排真实组合的集成验收 |

CLI 本身独立发行。Std 和 Tool 从实际需要选择 CLI，Ext 按需使用 Std，App 仅组装自身使用的组件。同一治理领域可以包含独立版本、独立证据与独立发布节奏的多个组件。

## 源码、协议与推荐的身份

公开源码由冻结的内部源码投影到根、CLI、Std、Tool、Ext 和 App 六个公共仓。用各仓 `SOURCE_MAP.json` 核对源组件、源树和投影树，再使用公开 SHA 核对 GitHub Actions 检出和 Release。Gitee 镜像复制已核验的公开字节。组件的独立发行与根接受是不同记录，根只推荐完成范围化验收的组合。

本导读以固定公开提交中的 [根架构](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/ARCHITECTURE.md)、[公共投影 ADR](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/adr/0003-public-projection-and-github-actions.md)以及 [CLI 当前架构](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/docs/architecture/CURRENT.md)为依据。公开协议设计看 [ADR-0075](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/docs/adr/0075-protocol-evolution-stable-core-open-extensions.md)，可操作诊断看 [ADR-0076](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/docs/adr/0076-actionable-diagnostic-contract.md)。CLI `3.1.1-beta.1` 的平台和下游状态需各自看发行或验收证据。
