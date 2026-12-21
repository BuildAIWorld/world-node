# 世界节点测试

[服务](server.test.ts)与[登录](auth.test.ts)验证 HTTP、来源绑定、会话与玩家存储。[存储](storage.test.ts)验证账户隔离、原件恢复与缓存淘汰。只使用隔离数据。链协议编解码用例归对应 SDK。

在工作区根运行 `npm test`。共享依赖构建后可执行 `node --import tsx --test world-node/test/*.test.ts`。

[上级目录](../README.md) · [开发约定](../AGENTS.md)

[资源测试](resources.test.ts) 在临时目录运行真实打包器并核对只读服务、缓存与隔离。

同一测试文件还覆盖多变体打包、双入口并存、移除摘要、清单损坏及失败后 ETag 不变。

server.test.ts 使用系统临时目录测试 gzip 与未压缩响应的一致性、拒绝 gzip、Vary、指纹资源、无指纹文件、深链接及动态目录的缓存隔离。

resources.test.ts 调用真实树木打包器，验证独立修订、条件读取、拒绝坏输入、摘要失效、跨格式引用隔离和写入拒绝。

树形用例调用 pack-models.mjs，覆盖错误品种、重复 ID、修订冲突、条件请求、删除、等长坏件和错误用途。

resources.test.ts 还用 pack-models.mjs --seasonal 验证季节清单与旧树形并存，覆盖条件请求、写入拒绝、错误版本、移除与损坏的摘要及跨格式引用。

resources.test.ts 用 pack-landscape.mjs 验证地表、矿石、树木并存，检查地表缺件、角色互换、旧摘要失效、条件请求和损坏隔离。

resources.test.ts 用 pack-mountains.mjs 检查山体条件请求、禁止写入、修订递增、移除、坏清单及与地表摘要的隔离。

resources.test.ts 用 pack-water.mjs 检查水域清单、只读与条件请求、摘要读取、版本递增、移除和缺少 default 的错误响应。
