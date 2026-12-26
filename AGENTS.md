# world-node 开发约定

先读本仓 README、各级目录说明与上级工作区约定。共享文档只读本机同级 docs，按 docs/README.md 定位，缺失时询问，不自行拉取。修改前检查状态、暂存区与工作树。文档先行，功能、方案与新目录须先获授权。不得导入兄弟源码、私人原件或钱包数据。运行 npm run check 和 git diff --check。仅按用户指示提交和推送。

## SDK 依赖

按照[节点 SDK 迁移边界](../docs/development/world-node/README.md#节点-sdk-迁移边界)，在 npm 正式包验证后与 Web 对齐四个直接依赖，锁定精确版本和完整性。只使用 Vara 的 /node 及素材公开入口。不要恢复本地归档、跨仓制包或浏览器钱包依赖。复测身份、网络、资源和存储隔离。
