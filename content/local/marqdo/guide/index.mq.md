---
title: Marqdo 文档导航
description: 从编写第一份可执行文档到集成工具、维护发行的阅读路径。
doc_id: marqdo/guide
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 文档导航

Marqdo 使用 Markdown 组织可读说明、知识单元和可调用函数。CLI 从同一份源文档生成静态分析结果，并在明确请求运行时求值。工具、扩展和桌面应用可以独立使用这些公开能力。

## 从任务开始

| 任务 | 阅读入口 |
| --- | --- |
| 安装 CLI，完成一次检查与调用 | [快速入门](quickstart.mq.md) |
| 理解标题、执行载体、分支、循环和引用 | [语法与编写](syntax.mq.md) |
| 修复可读性诊断并接入 CI | [Lint](lint.mq.md) |
| 理解运行时、宿主、治理树与公开投影 | [架构导读](architecture.mq.md) |
| 消费 Analysis、Observation 或结构化诊断 | [协议与诊断](protocols.mq.md) |
| 安装 Tool 或选择扩展机制 | [工具与扩展](tools-and-extensions.mq.md) |
| 安装、验收和维护 MQDH | [MQDH 桌面与更新](mqdh.mq.md) |
| 准备候选、发版、镜像和恢复 | [发行操作手册](release.mq.md) |

## 如何确定适用版本

作者先用 `marqdo --version` 确认产品发行。集成 Tool 时，用 `marqdo inspect --environment --json` 核对安装环境的稳定协议身份和命名能力。发行维护者要核对标签、公开 SHA、工作流实际检出、制品摘要和目标平台验收。官网的根推荐组合与单个仓的独立发行各有证据。

本目录是 Wiki 的中文导读和操作手册。语言、协议和发行要求分别由责任源码维护。精确行为以 [CLI 规范](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/spec/mapping.md)、[根架构](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/ARCHITECTURE.md)和[根发行政策](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/RELEASE-POLICY.md)为准。每篇页面都可下载原始 `.mq.md`。
