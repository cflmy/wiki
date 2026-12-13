---
title: 从零编写和验证一个 Marqdo 函数
description: 选择 CLI 发行、初始化项目、编写有类型的函数并用静态检查和显式调用验收。
doc_id: marqdo/users/quickstart
project: marqdo
status: current
owner: wiki-maintainers
---

# @knowledge 从零编写和验证一个 Marqdo 函数

## 准备工作目录

从对应平台的发行说明选择 CLI 归档，解包前核对发布方的 SHA-256。保持 CLI 与同一归档中的 `marqdo-provider-worker` 在同一目录。已有项目时先查看 `marqdo.yaml` 对 CLI 的要求。本例以 CLI `3.1.1-beta.3` 验证，不需要额外组件。参见 [CLI 归档安装说明](https://github.com/cflmy/marqdo-cli/blob/92d7829e23001acdae9e6896f95cdc9101db55f5/docs/developers/quickstart.md)。

```sh
marqdo --version
marqdo init shipping-demo
cd shipping-demo
```

## 将计价规则写入源文档

在新项目中将下列内容保存为 `index.mq.md`。函数收取固定的三元包装费，商品单价乘以件数得到商品小计。本例输入为非负整数，金额单位为元。

```markdown
# @knowledge 订单计价

订单总价包含商品小计及每单三元包装费。此示例以整数元计价。

## @exec 总价

根据商品单价和件数计算一笔订单的总价，返回含包装费的整数元金额。

`params(单价: Int, 件数: Int)`

单价表示每件商品的整数元价格，件数表示订单内购买的商品数量。这个示例允许用零件订单验证固定费用，两项参数都应为非负整数。

### 计算商品小计

商品小计的单位为元。先计算小计，便于按价格或件数核对计价结果。

**商品小计 = 单价 * 件数**

### 加入包装费

每单固定收取三元包装费。返回值保持整数元。

*return 商品小计 + 3*
```

`@knowledge` 标题下可以说明前提、约束和依据。`@exec` 的二级标题声明函数，开头的 `params` 声明调用参数，每个执行载体容纳一条语句。将语法片段放在知识区段或围栏中，阅读时可以直接看到写法。需要复杂控制流时，按[语法与文档编写](../guide/syntax.mq.md)的列表结构安排分支与循环。

## 检查签名并验证预期结果

```sh
marqdo check index.mq.md --json
marqdo inspect index.mq.md --signature
marqdo call index.mq.md 总价 --arg 单价=12 --arg 件数=2 --mode pure --output json
marqdo call index.mq.md 总价 --arg 单价=12 --arg 件数=0 --mode pure --output json
```

两个调用应分别返回 `27` 和 `3`。`check` 静态分析文稿，`inspect` 提供真实签名，`call` 按参数运行函数。用错误的参数名或文本值做负例时，核对退出状态与工具实际返回的诊断。若要用 `run` 执行入口，先确认文稿确实有相应的入口函数。
