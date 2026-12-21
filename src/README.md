# 世界节点实现

[index.ts](index.ts) 配置环境、数据库路径、监听及退出。服务接口归 [api](api/README.md)，[accounts](accounts/README.md) 负责私人原件，[public](public/README.md) 管理可展示副本。三者独立，禁止共用存储、清理策略或对外访问权限。

[上级目录](../README.md) · [开发约定](../../AGENTS.md)
