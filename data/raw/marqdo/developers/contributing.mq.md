---
title: 定位责任仓并验证变更
description: 选择正确的责任仓，使用知识索引找到合同、实现与测试，并按候选和平台记录证据。
doc_id: marqdo/developers/contributing
project: marqdo
status: current
owner: wiki-maintainers
---

# @knowledge 定位责任仓并验证变更

## 从实际工作区定位问题

1. 阅读当前目录适用的 `AGENTS.md`、已批准工单与责任仓合同。用 `git status --short --branch` 和 `git rev-parse HEAD` 核对工作区与提交。涉及内部递归组装的任务同时核对子模块的固定提交。
2. 在责任工作区通过 `marqdo knowledge query '术语或错误码' --limit 5` 定位合同、实现和现有验收入口。首次建立索引时，使用该工作区声明的范围。例如根工作区的范围文件是 `docs/knowledge.scope`。取得候选后打开原文，再沿源路径读实际代码。
3. 复现问题并记录第一个违反合同的边界。组件实现由功能责任仓修复，领域组合由聚合仓验收，根仓处理跨领域组合和公共投影。涉及多个组件时记录每个消费者应验证的行为及固定输入。参见 [仓库任务路由](https://wiki.cflmy.com/docs/marqdo/core/repository-tasks)。

## 选择对应的本地验收入口

在独立 CLI 责任仓根运行：

```sh
cargo test --workspace --locked
```

在已装配的内部根工作区运行结构和集成脚本的单元测试。先核对当前仓库指引与子模块状态，确认实际检出符合本次候选。

```sh
python3 scripts/check-layout.py --checkouts
python3 scripts/check-repo-conventions.py
python3 -m unittest discover -s tests/integration
```

Tool、Std、Ext 和 App 使用各自责任仓的测试或候选入口。明确本地组件结果覆盖的范围，再在受影响的消费者上核对组合。需要发布时，把实际候选提交、平台、命令、退出码和制品摘要串联到同一证据。未执行的检查写 `UNVERIFIED`。参见 [根开发说明](https://wiki.cflmy.com/docs/marqdo/core/development)和[发行需求](../guide/release-require.mq.md)。
