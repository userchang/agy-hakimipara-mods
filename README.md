# AGY哈基米控制台 · 社区插件市场仓库 (`agy-hakimipara-mods`)

本仓库为 **AGY哈基米控制台 (`agy-hakimipara`)** 的独立社区扩展插件仓库，采用「提交 PR 审核 → 自动打包 Release → `registry` 分支索引分发」的零服务器安全上架机制。

---

## 一、在基米控制台接入本仓库

- **索引地址（`registry` 分支）**：
  ```text
  https://raw.githubusercontent.com/userchang/agy-hakimipara-mods/registry/index.json
  ```
- 打开 AGY哈基米控制台顶部 **「商店」→「源与开发」**：
  - 索引模式选 **「GitHub 官方社区仓库」**（或 **「自动」** / **「自定义索引 URL」** 粘贴上方地址）并保存刷新即可浏览与一键安装全部插件。

---

## 二、当前收录插件

| 插件 ID | 名称 / 胶囊名 | 归属模块 | 说明 |
|---|---|---|---|
| `fluidsynth-composer` | `FluidSynth · AI 编曲工坊` / `AI 编曲工坊` | `daily`（日常工作台） | 内置纯源码 FluidSynth MCP + `setupGuide` 交互引导，一键拉取引擎与 MIT 音色库并注册 MCP |
| `test-daily-*` / `test-behavior-*` / `test-channels-*` / `test-ops-*` | 12 个先行测试占位插件 | 四大模块各 3 个 | 用于测试预览版商店分类、安装升级与左侧胶囊折叠/排序交互 |

---

## 三、提交新插件（PR 流程）

1. Fork 本仓库，在 `extensions/<你的插件id>/` 下创建插件目录（每个 PR 仅提交一个插件）：
   - `extension.json`（必填：含 `id`、`name`、`version`、`description`、`module`、`capsuleId`、`capsuleLabel`、`capabilities` 等）
   - `index.mjs`（必填：`export default { ... }`，可选导出 `setupGuide({ config, extensionDir })` 渲染控制台安装引导卡片）
   - `README.md`（必填：说明功能、用法与访问的网络地址）
   - `LICENSE`（必填：开源协议，如 MIT）
2. **模块与胶囊要求**：`extension.json` 中的 `module` 必须填写控制台四大模块之一（`daily` / `behavior` / `channels` / `ops`）；**若不属于前三者，统一填 `"ops"`（管理与运维）**，并填写对应的 `capsuleId` 与简短 `capsuleLabel`。详情见 [docs/MODULE_SPEC.md](./docs/MODULE_SPEC.md)。
3. 本地运行校验与打包检查（要求 Node.js >= 22.2）：
   ```bash
   npm run check
   npm run pack
   npm run catalog
   ```
4. 向 `main` 分支发起 Pull Request，等待审核合并即可。

---

## 四、启用 GitHub Actions 自动审核与发版（仓库管理员）

现成的 PR 自动检查与合入自动发版工作流已存放在 [`docs/workflows/`](./docs/workflows/)（`pr-check.yml` 与 `publish.yml`）。由于普通 OAuth `repo` 令牌不含 `workflow` 权限，若需在 GitHub 上启用自动 CI：

```bash
gh auth refresh -s workflow
# 将 docs/workflows/*.yml 移动到 .github/workflows/ 后推送即可生效
```
