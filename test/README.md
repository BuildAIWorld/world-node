# 世界节点测试

[服务](server.test.ts)与[登录](auth.test.ts)验证 HTTP、来源绑定、会话与玩家存储。[存储](storage.test.ts)验证账户隔离、原件恢复与缓存淘汰。只使用隔离数据。链协议编解码用例归对应 SDK。

在工作区根运行 `npm test`。共享依赖构建后可执行 `node --import tsx --test world-node/test/*.test.ts`。

[上级目录](../README.md) · [开发约定](../../AGENTS.md)
