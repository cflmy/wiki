---
title: Marqdo 开发者文档
description: 为 Marqdo 本体与生态贡献者提供责任仓、开发验证、公开合同和发行资料的入口。
doc_id: marqdo/developers
project: marqdo
status: current
owner: wiki-maintainers
---

# @knowledge Marqdo 开发者文档

本目录面向维护 CLI、标准库、Tool、扩展、应用与根治理的贡献者。要编写或验证使用 Marqdo 的项目，从[使用者文档](../users/index.mq.md)进入。

## 定位更改的责任范围

| 更改范围 | 权威入口 |
| --- | --- |
| 公共语法、解释器、CLI、宿主与运行时 | [Marqdo CLI](https://github.com/cflmy/marqdo-cli) |
| 标准库模块与 Bundle | [Marqdo Std](https://github.com/cflmy/marqdo-std) |
| Knowledge、Lint、View 等外部工具 | [Marqdo Tool](https://github.com/cflmy/marqdo-tool) |
| 扩展机制的消费者与 Web 领域 | [Marqdo Ext](https://github.com/cflmy/marqdo-ext) |
| MQDH 应用与桌面发行 | [Marqdo App](https://github.com/cflmy/marqdo-app) |
| 根治理、公共源码投影与发行组合 | [架构投影](https://wiki.cflmy.com/docs/marqdo/core/architecture)、[根发行政策](https://wiki.cflmy.com/docs/marqdo/core/release-policy) |

## 进入开发和验收

- [定位责任仓并验证变更](contributing.mq.md)按组件、领域和根工作区说明开发入口与证据要求。
- [维护公开协议和工具集成](protocols.mq.md)指向兼容扩展、诊断和消费者测试的责任规范。
- CFLMY 原文提供[智能体开发需求](../guide/development-require.mq.md)与[发行需求](../guide/release-require.mq.md)。准备候选与核验制品时见[发行操作手册](../guide/release.mq.md)。
