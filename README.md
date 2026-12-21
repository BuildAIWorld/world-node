# 世界节点

[工作区](../README.md) · [开发约定](../AGENTS.md) · [源码](src/README.md) · [测试](test/README.md)

链下 Node.js 服务。服务端通过 @myaiworld/vara 访问网络和验签，账户与资产的权威状态由对应链决定。节点不持有玩家钱包密钥。

- [入口](src/index.ts)默认监听 127.0.0.1:3001。HOST 和 PORT 控制监听地址，APP_ORIGIN 指定登录来源。仅将 WEB_DIST 指向已构建的公开网页。
- [API](src/api/README.md)提供 /api/health、/api/atlas、网络状态、登录和玩家会话，/ws 广播在线连接数。每个环境独立使用 `.local/<环境>/postgres/` 下的 PGlite。一次性挑战留在进程内，实例之间不共享会话。
- [账户原件](src/accounts/README.md)与[公共缓存](src/public/README.md)由调用方提供各自的存储根。两者均未挂载为 HTTP 路由。清理缓存不能删除原件。禁止提交或公开 .local、密钥或私人原件。

在根目录安装依赖并执行 `npm run typecheck` 构建共享包、链适配和节点。单独开发用 `npm run dev -w @myaiworld/world-node`，构建用 `npm run build -w @myaiworld/world-node`，启动构建版用 `npm run start -w @myaiworld/world-node`。联调用根命令 `npm run dev`。
