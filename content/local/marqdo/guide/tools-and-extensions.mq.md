---
title: Marqdo 工具、标准库与扩展
description: 从文档消费和运行时能力两个角度，选择 Tool、Std、Package、Plugin、Provider 或 Foreign。
doc_id: marqdo/guide/tools-and-extensions
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 工具、标准库与扩展

## 选择 Tool

| 任务 | 工具 |
| --- | --- |
| 阅读执行文档、定位单元和相关运行信息 | View |
| 编译文档来源明确的知识数据 | Knowledge |
| 运行受支持的证明检查，回看证据范围 | Prove |
| 查看可读性、控制结构与链接诊断 | Lint |
| 按固定协议验证消费者和适配器 | Conformance |

安装前校验 Tool 的发行归档和 bundle manifest。将 `requires.protocols` 声明的协议身份与能力同本机的[环境报告](protocols.mq.md)核对。注册后用 `marqdo tool list` 查看，移除时用 `marqdo tool remove COMMAND`。Tool 是当前用户权限下的独立进程，审查它的来源和可执行文件。项目语言运行时的能力授权与 Tool 进程权限各自管理。

## 为文档选择能力边界

| 需要 | 入口 | 核对事项 |
| --- | --- | --- |
| 通用算法和低层包装 | 所需 Std 组件或官方 Bundle | 固定真实模块版本及兼容 CLI |
| 独立发布的文档库 | Package | 明确导入、包版本与锁文件 |
| 原生可调用实现 | Plugin | 审查 ABI、制品摘要、运行授权及实际隔离 |
| 领域资源与操作 | Resource Provider | 核对资源种类、操作、manifest、预算和授权 |
| 显式调用外部语言代码 | Foreign | 核对 Code 资源、Kernel、输入输出和宿主权限 |
| 设计模型与交互预览 | Web Design 与 Web Preview | 按同候选能力匹配，发布支持范围看各自验收 |

Foreign 的现行底层是 F-A 单次受控调用。已登记的解释器和真实环境决定能否执行。同一 Code 资源可以被明确引用，围栏在静态检查与页面阅读时只作为知识数据。长任务监督、进程树取消、统一 Shell 和 PowerShell Provider 及细粒度授权仍属外联演进设计，使用这些能力前须查看已交付的公开合同和冻结制品。

继续阅读 [工具作者合同](https://github.com/cflmy/marqdo-cli/blob/97fc603da8cb0fa4bd62a161ba7e869331c89102/spec/cli-tool.md)、[扩展选择与锁](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/extension-selection.md)及 [Foreign 当前规范](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/foreign.md)。官方制品查 [Tool Releases](https://github.com/cflmy/marqdo-tool/releases)、[Std Releases](https://github.com/cflmy/marqdo-std/releases)和 [Ext Releases](https://github.com/cflmy/marqdo-ext/releases)。
