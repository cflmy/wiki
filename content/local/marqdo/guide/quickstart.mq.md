---
title: Marqdo 快速入门
description: 选择和校验 CLI 归档，创建文档项目，检查、调用与排查常见失败。
doc_id: marqdo/guide/quickstart
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge Marqdo 快速入门

## 安装并检查环境

在 [Marqdo 下载中心](https://marqdo.com/download/)选择已验收的组合，或从 [CLI 原始发行](https://github.com/cflmy/marqdo-cli/releases)按精确标签选择目标归档。下载归档和配套摘要，在解压前与该发行的可信 SHA-256 核对。Windows 用对应 ZIP，Linux 和 macOS 用对应 tar.gz。可下载资产与原生运行支持分别查各目标的发行证据。

下面以 CLI `3.1.1-beta.1` 的 Linux x86_64 归档演示。命令在下载目录运行。

```bash
sha256sum -c marqdo-3.1.1-beta.1-x86_64-unknown-linux-gnu.tar.gz.sha256
tar -xzf marqdo-3.1.1-beta.1-x86_64-unknown-linux-gnu.tar.gz
cd marqdo-3.1.1-beta.1-x86_64-unknown-linux-gnu
./marqdo --version
export PATH="$PWD:$PATH"
marqdo inspect --environment --json
```

保持 `marqdo` 和同源 `marqdo-provider-worker` 位于同一目录。迁移安装时移动整套归档内容。归档之外的 Std Bundle、Tool 或 Ext 按项目实际需要另行准备并固定版本。

## 创建项目与检查

```bash
marqdo init demo
cd demo
marqdo check index.mq.md
marqdo call index.mq.md main
```

`init` 生成 `marqdo.yaml`、`index.mq.md` 和 `.gitignore`。可以把入口替换为下面只包含纯计算的示例。调用输出为 `42`。

```markdown
# @knowledge 入门示例

## @exec main

将输入的一份计数乘以二，得到总计数。

**结果 = 21 * 2**

单位保持为件。

*return 结果*
```

```bash
marqdo check index.mq.md --json
marqdo check index.mq.md --emit analysis.json
marqdo run index.mq.md --output json
marqdo call index.mq.md main --output json
```

`check` 静态准备项目。需要机器可读的分析文件时加 `--emit`。`run` 使用入口函数，`call` 显式接受文件和函数名两个位置参数。需要传参时，按实际函数签名使用 `--arg 名称=值`。

## 从失败定位问题

- 语法或绑定失败时，先看稳定诊断码、所在文件与位置，再看[语法与编写](syntax.mq.md)。
- 缺少 Worker 时核对同源二进制的目录、版本与权限，再重试。
- 安装 Tool 遇到代际或能力不符时，比较环境报告与该包的 manifest，再选择匹配的发行组合。
- 阅读已有文档时可先从 `check` 和 [Lint](lint.mq.md) 开始，运行前按项目实际副作用审查权限。

依据见 [CLI 开发者快速入门](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/docs/developers/quickstart.md)、[兼容性说明](https://github.com/cflmy/marqdo-cli/blob/85a006e71e40b0d37aac9af477afe0ad7bfcdf89/COMPATIBILITY.md)和 [3.1.1-beta.1 原始发行](https://github.com/cflmy/marqdo-cli/releases/tag/v3.1.1-beta.1)。
