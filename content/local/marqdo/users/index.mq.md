---
title: Marqdo 使用者文档
description: 编写并验证 Marqdo 项目，用知识编译支持人和智能体查阅、修改与验收。
doc_id: marqdo/users
project: marqdo
status: current
owner: wiki-maintainers
---

# @knowledge Marqdo 使用者文档

Marqdo 以 Markdown 为源文档。项目可以用 `.mq.md` 记录规则和依据，也可以在其中声明可调用的函数。CLI 提供静态检查与显式调用，Knowledge Tool 从文稿生成可检索的本地索引。

## 按任务选择入口

| 任务 | 阅读入口 |
| --- | --- |
| 创建项目并验证第一个纯函数 | [从零编写和验证一个函数](quickstart.mq.md) |
| 让智能体在已有项目中定位、修改并验证实现 | [智能体开发流程](agent-workflow.mq.md) |
| 编译文档和代码知识，按来源追溯查询结果 | [编译、检索与核对项目知识](knowledge.mq.md) |
| 查看标题、载体、引用与控制流的完整示例 | [语法与文档编写](../guide/syntax.mq.md) |
| 改善执行文档的阅读结构 | [Marqdo Lint 使用指南](../guide/lint.mq.md) |
| 使用桌面工作台 | [MQDH 文档](../../mqdh/index.mq.md) |

若要修改 Marqdo CLI、工具、标准库或扩展本身，请从[开发者文档](../developers/index.mq.md)进入责任仓。语言行为以对应 CLI 发行的[源码映射规范](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/spec/mapping.md)和实际检查结果为准。
