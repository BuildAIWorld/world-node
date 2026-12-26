# world-node 开发约定

先读本仓 README、各级目录说明与上级工作区约定。共享文档只读本机同级 docs，按 docs/README.md 定位，缺失时询问，不自行拉取。修改前检查状态、暂存区与工作树。文档先行，功能、方案与新目录须先获授权。不得导入兄弟源码、私人原件或钱包数据。运行 npm run check 和 git diff --check。仅按用户指示提交和推送。

## SDK 依赖

按照[节点 SDK 迁移边界](../docs/development/world-node/README.md#节点-sdk-迁移边界)，在 npm 正式包验证后与 Web 对齐四个直接依赖，锁定精确版本和完整性。只使用 Vara 的 /node 及素材公开入口。按 [Vara 地址簿](../docs/development/blockchain/deployments.md) 选择网络。DEV 与 Web、Council 共用唯一节点，网络状态和身份验证不依赖世界绑定。不要恢复本地归档、跨仓制包或浏览器钱包依赖。复测身份、网络、资源和存储隔离。

## npm 自动发布

按 [OPS-0020](../docs/development/devops/README.md#ops-0020) 执行。上游通过受保护标签（`protocol-vX.Y.Z`、`game-core-vX.Y.Z`、`vara-sdk-vX.Y.Z`、`assets-sdk-vX.Y.Z`）触发 GitHub Actions 的 `publish.yml`，使用 npm Trusted Publishing（OIDC）。普通推送、PR 和只读演练不会发包。本仓只消费正式包。

升级前确认对应版本的 `verify` 已通过，核对 npm 精确版本、SHA-512 和独立安装。回读未通过时保留旧锁，禁止改用本地归档或兄弟仓源码。更新 `package.json` 和 `package-lock.json`，按公开接口变化适配，运行 `npm ci --ignore-scripts` 和 `npm run check`。复验网络读取、登录和资源及存储隔离。
