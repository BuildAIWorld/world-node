# 世界节点

[工作区](https://github.com/BuildAIWorld/my-ai-world/blob/main/README.md) · [开发约定](AGENTS.md) · [源码](src/README.md) · [测试](test/README.md)

链下 Node.js 服务。服务端通过 @myaiworld/vara 访问网络和验签，账户与资产的权威状态由对应链决定。节点不持有玩家钱包密钥。

- [入口](src/index.ts)默认监听 127.0.0.1:3001。HOST 和 PORT 控制监听地址，APP_ORIGIN 指定登录来源。仅将 WEB_DIST 指向已构建的公开网页。
- [API](src/api/README.md)提供 /api/health、/api/atlas、网络状态、登录和玩家会话，/ws 广播在线连接数。每个环境独立使用 `.local/<环境>/postgres/` 下的 PGlite。一次性挑战留在进程内，实例之间不共享会话。
- [账户原件](src/accounts/README.md)与[公共缓存](src/public/README.md)由调用方提供各自的存储根。两者均未挂载为 HTTP 路由。清理缓存不能删除原件。禁止提交或公开 .local、密钥或私人原件。

按[主仓固定版本构建说明](https://github.com/BuildAIWorld/my-ai-world/blob/main/scripts/README.md#rebuild-the-private-packages)生成两个本地依赖。在独立仓根放置由主仓 game.json 核对的 myaiworld-assets-0.2.0.tgz 和 myaiworld-vara-0.2.0.tgz。使用 Node 24 执行 `npm ci && npm run check`。锁文件校验两包，禁止提交压缩包。开发用 `npm run dev`，构建用 `npm run build`。构建后用 `npm start` 启动。

可选环境变量 OFFICIAL_RESOURCES 指向独立的本地官方资源目录，使用绝对路径。运行源码及 dist 均依赖已安装的 @myaiworld/assets/schemas 中的小屋、树木、地表、矿石、山体、水域和清单校验器。[生成与更新](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md) · [只读 API](src/api/README.md)

生产静态服务从同一 WEB_DIST 提供原文件和预压缩副本。仅 [Vite 带指纹的构建资源](https://github.com/BuildAIWorld/web/blob/main/README.md#生产加载与分发) 使用长期缓存。变更时需保证文件名随内容更新。

[My AI World](https://github.com/BuildAIWorld/my-ai-world) · [License](LICENSE) · GPL-3.0-or-later WITH Classpath-exception-2.0
