---
title: Marqdo 发行需求
description: 人类撰写的发行需求，视作最高指导性需求，由人工维护并禁止无授权修改
doc_id: marqdo/guide/release-require
project: marqdo
status: reference
owner: cflmy
---

# @knowledge 发行需求

marqdo的发行版本分为下面的几种：

beta、rc、stable、LTS

marqdo的发行项分为：

cli、tool、std、ext、app

其中的app中最核心的内容是marqdo harness也就是MQDH，为dsh的二次开发版本，为marqdo统一生态的出口，便于用户操作和使用。

## @knowledge 有向无环图的发布依赖

在marqdo的设计旧的架构中，由于循环依赖导致无法正常的发布，因此特别设计了将整体设计为有向无环的发布工作。

|发行项|发行版本|依赖|阻塞项|
|-----|-----|-----|-----|
|cli|beta|绝对禁止任何依赖，允许随时发布|无|
|tool|beta|cli beta|cli beta版本就绪，协议就绪|
|std|beta|cli beta|cli beta版本就绪，协议就绪|
|ext|beta|cli beta、std beta(可选)|cli版本就绪，协议就绪。若声明依赖 std，则对应 std beta 就绪|
|app|beta|cli beta、std beta、tool beta、ext beta|所有beta依赖就绪|

上面是beta版本的发布依赖，而对于rc、stable、LTS则可以采用传统的晋升方式。

> 目前marqdo还处于探索阶段，因此暂时只发beta版本。对于部分要求实际真机构建的产物，beta版本允许使用github action代替（仍不发布到ubuntu PPA）。

## @knowledge 发布平台

发布平台分为下面几种：

github、gitee、gitea、ubuntu PPA、对象存储、npm包

上面几种发布平台要求如下：

1. github: 唯一权威的发布平台，发布产物必须通过github action构建得到，并镜像同步到其他的平台(除ubuntu PPA需要内部自行构建)
2. gitee：github镜像，用于国内发布
3. gitea: 内部发布渠道，用于同步
4. ubuntu PPA: beta不发布构建，其余版本向开发者询问
5. 对象存储：镜像同步，用于镜像过大无法上传到github或者gitee。所有构建产物都应该上传，确保成为网络无法联通的兜底选项。
6. npm包: 若是npm包应该自动上传到此处，确保同步。

请你注意发布产物必须满足linux、windows、mac三端发布的要求，构建失败的时候，允许先发布其他平台，修复Bug之后再发布构建失败的平台产物，但是版本号不得变更，这属于构建问题，不应该升级版本号。

## @knowledge 发布流程

发布流程应该满足下面的要求：

1. 本地构建确保源码无误
2. 检查CI/CD配置
3. 推送远程，获得构建产物
4. 检查是否出现构建失败，根据日志修复，得到本地验证之后重新推送
5. 重复直到得到正确的构建产物
6. 在构建产物就绪后，将其同步到其他位置（gitee、gitea、对象存储、npm包等）
7. 更新官网[www.marqdo.com](https://www.marqdo.com)，修改仓库并提交到gitea即可，由gitea和自部署的woodpecker自动流水线进行部署，完成后验证官网状态。
8. 更新根仓库的发布，确保根仓库得知发布产物。

## @knowledge 注意事项

- GitHub 无法直接连接时，可以通过 https://ghproxy.cflmy.top 获取公开源码及公开制品，下载后必须核验摘要，不允许通过公共代理传输私有仓库凭据。
- GitHub Actions 是官方软件制品的唯一构建平台，Woodpecker 可以继续负责官网部署，不参与软件制品的重新构建。
- Gitee、对象存储、官网等同步失败，不撤销已经完成的 GitHub 原始发行；保留未完成状态并独立重试。但在所有要求的渠道同步之前，不得宣称整个发行流程已经完成。