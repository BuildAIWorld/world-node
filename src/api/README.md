# 服务实现

server.ts 组装服务，auth.ts 与 players.ts 处理身份和玩家数据，network.ts 组织网络查询。禁止把会话数据当成最终产权依据。

[上级目录](../README.md) · [开发约定](../../AGENTS.md)

[resources.ts](resources.ts) 接收 createServer 的 resourceRoot。GET /api/resources/cottage.json 支持 ETag 复查，GET /api/resources/加当前清单的 SHA-256 返回不可变 JSON。并发上限 16，超限 503。未配置、缺失、非法或非当前文件返回 404。仅限受控目录，禁止链接和任意写入。与认证和私人缓存隔离。

[resourceFiles.ts](resourceFiles.ts) 负责限量读取普通文件、目录 ETag、内容摘要与格式检查。调用方只传入受信入口名或已验证清单中的描述，HTTP 参数不得直接构造文件路径。

GET /api/resources/index.json 提供 [catalog/2](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#多变体更新) 和 ETag。缺失返回 404，已配置但目录损坏返回 503。内容路由只读取任一有效清单仍引用的文件，每次核对摘要、长度及格式。一个清单损坏不阻止另一入口独立工作。

[server.ts](server.ts) 通过 @fastify/static 的 preCompressed 协商编码，发送 Vary: Accept-Encoding。assets 下匹配 Vite 八位指纹命名的脚本、样式及图像缓存一年并标记 immutable。HTML、深链接入口与无指纹文件返回 no-cache。该策略只对公开 Web 构建生效，不能把私人文件或动态清单复制进去。

GET /api/resources/trees.json 提供[库存树木配色](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#树木配色)，沿用 index.json 的 ETag 和错误语义。内容必须通过引用它的清单所对应的格式校验。错误用途引用不可阻断其他有效清单。

GET /api/resources/tree-models.json 提供[树形与品种](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#树木造型与品种)。沿用 trees.json 的条件请求和错误语义。路由按各清单对应的解码器逐项验证摘要文件，配色与树形不可相互授权。

GET /api/resources/tree-models-v2.json 只读分发[季节树形](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#树木季节与积雪)。按 tree-model/2 校验引用，旧清单仍按各自格式校验。未配置或文件不存在返回 404，目录存在但损坏返回 503。节点不收集地块天气。

GET /api/resources/landscape.json 只读分发[地表与矿石](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#地表与矿石)，沿用树形清单的 ETag、404 与 503 语义。摘要请求按清单 ID 检查 ground 与 ore，未通过任何有效引用校验返回 404。节点不提供环境输入。

GET /api/resources/mountains.json 独立分发[山体](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#山体与坡面积雪)。沿用 ETag、404 和 503 规则。摘要内容须符合对应清单的用途，mountain/1 不授权地表或库存数据。

GET /api/resources/water.json 独立分发[水域样式](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#水域与冰雪覆盖)。仅允许按已授权摘要读取 water/1，沿用 ETag、404 和 503 规则。清单缺少 default 时拒绝服务该组。
