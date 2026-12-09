---
title: MQDH
description: Marqdo Harness（MQDH）的文档入口，涵盖独立架构设计、能力与插件集成、知识获取及发行说明。
doc_id: mqdh
project: mqdh
status: reference
owner: wiki-maintainers
---

# @knowledge MQDH

MQDH（Marqdo Harness）基于 DSH 二次开发，是 Marqdo 生态的统一交互出口与工作台。它通过分离控制平面与外部能力、采用轻提示词与按需知识挂载，让知识与工具独立演进而不依附于单一 Harness。

## 从任务开始

- [为什么 MQDH 需要独立存在？](guide/why-mqdh.mq.md) 说明控制平面与能力边界、为何不直接止步于 DSH 插件集合以及生态开放性。
- 了解 MQDH 与 Marqdo CLI / Tool / Std / Ext 的协作时，优先查阅架构与公共协议契约，再按任务读取对应知识与扩展。
- 涉及版本发布、镜像同步与流水线规范时，以 Marqdo 发行需求与对应构建/发布文档为准。

责任仓的规范、架构决策和发布政策随 Wiki 快照投影，可从本项目的 LLMS 索引读取对应的单篇 Markdown。

> !important owner 为 cflmy 的文档为人类开发者手动撰写的，视作最高的文档权威，修改时必须请求允许，未得到授权禁止私自更改。