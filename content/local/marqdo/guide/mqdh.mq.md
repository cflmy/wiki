---
title: MQDH 桌面、运行时与更新
description: 区分可下载的 MQDH 资产、用户安装路径、托管运行时与分层更新设计。
doc_id: marqdo/guide/mqdh
project: marqdo
status: reference
owner: wiki-maintainers
---

# @knowledge MQDH 桌面、运行时与更新

## 选择交付入口

- 桌面使用已验收的目标安装器。公开发行包括 Linux x86_64 的 DEB、Windows x86_64 的 NSIS 和 Apple Silicon 的 DMG。按具体标签核对安装验收、签名或公证情况，以及首次启动所需的托管归档。
- 开发和命令行用户可以选择公开包 `@cflmy/mqdh`。先查精确版本的 `engines`、`bin` 和 registry integrity。桌面自备的 Node 与 npm 用户自己的 Node 是不同运行环境。
- 需要离线或镜像路径时，使用该发行记录中的完整资产组合和摘要。先验证在禁用原始源的目标环境中能完成首次引导。

2026-12-08 核对的桌面发行是 [mqdh-v3.1.0-beta.7](https://github.com/cflmy/marqdo-app/releases/tag/mqdh-v3.1.0-beta.7)，附带各平台应用及 Node 归档。公开 npm 可读回 `3.1.0-beta.5`。这两个发布轨道的版本和证据各自核对。根推荐组合见[下载中心](https://marqdo.com/download/)，其范围依据接受记录。

## 用户侧引导和排查

桌面安装器负责启动或准备应用，MQDH 在用户批准后准备自身所需的 Marqdo 运行环境。先在目标机器核对引导状态、实际界面和私有工作区，再检查 CLI、Worker、Bundle 和启用工具的真实版本。出现失败时保留脱敏诊断、平台、精确版本和失败阶段。

在提供这些命令的版本中，维护者可以先读取状态。命令参数以已安装版本的 `--help` 为准。

```bash
mqdh doctor --json
mqdh update check --channel beta --json
```

网络或镜像异常时先验证所选官方资源以及大小、摘要和平台，再按诊断选择受支持的镜像或离线路径。记录原始资产和镜像的独立可用性。已在本机正常运行的版本应保留为恢复入口。

## 分层发行设计

桌面宿主负责可信启动、窗口、进程和恢复。托管应用负责更新计划、进度及下载验证，应用依赖的 Node 由桌面侧按平台准备。CLI、Std、Tool、Ext 继续独立发行；MQDH 以实际能力和摘要装配组合，用户数据保留在独立目录。

分层方向是让普通应用变更在同一宿主上切换，宿主能力、安全或恢复合同变化时再发行安装器。公开桌面 Beta 已交付拆分的 Node 和应用归档。应用 A → B → C 在同一宿主内升级、断网启动和带数据回退，仍须在对应候选上取证后才能声明整个路径可用。公开 npm 产品包复用现有名称和发行入口，桌面可消费同一产品源码生成的预构建平台归档。

## 维护者验收

1. 在无 Node/npm/pnpm/Rust/Marqdo 预装的真实目标环境验收桌面首次启动与引导。分别记录包名、平台、源 SHA、大小、摘要及签名状态。
2. 在隔离环境验证初装、升级和恢复。若候选提供 `mqdh update install --confirm` 与 `mqdh update rollback --confirm`，在核对计划、数据边界和回退点后使用。验证失败时旧组合可启动，用户工作区仍可读写。
3. npm 路径固定实际 tarball、完整运行依赖和 `dist.integrity`。各平台安装器、托管应用和 npm 包分别冷装，完整结果各自登记。

参见 [公开 MQDH 发布入口](https://github.com/cflmy/marqdo-app/blob/419f7d2de63434b22b02ee602d9229438b338636/.github/workflows/mqdh-release.yml)、[npm 包记录](https://www.npmjs.com/package/@cflmy/mqdh)、[根发行政策](https://github.com/cflmy/marqdo/blob/73ff983638a07642873c184fc264331c96cd8b48/docs/RELEASE-POLICY.md)及[发行操作手册](release.mq.md)。
