# AGY哈基米控制台 · 社区插件市场仓库 (`agy-hakimipara-mods`)

本仓库为 **AGY哈基米控制台 (`agy-hakimipara`)** 的独立社区扩展插件仓库，采用「提交 PR 审核 → 自动打包 Release → `registry` 分支索引分发」的零服务器安全上架机制。

---

## 一、在基米控制台接入本仓库

- **索引地址（`registry` 分支）**：
  ```text
  https://raw.githubusercontent.com/userchang/agy-hakimipara-mods/registry/index.json
  ```
- 打开 AGY哈基米控制台顶部 **「商店」→「源与开发」**：
  - 索引模式选 **「自定义索引 URL」**，粘贴上方地址并保存即可直接浏览与一键安装全部插件。

---

## 二、当前收录插件

| 插件 ID | 名称 | 归属模块 | 说明 |
|---|---|---|---|
| `overview-quick-notes` | 运行总览 · 快捷备忘 | `overview`（运行总览） | `/memo` 会话快捷记事与查看 |
| `persona-fortune` | 猫猫形象 · 今日运势签 | `persona`（猫猫形象） | `/fortune` / `/今日运势` 0-Token 抽签 |
| `live-keyword-watch` | 日常围观 · 关键词哨兵 | `live`（实时/日常围观） | 监听关注关键词并统计最近命中摘要 |
| `ops-ping-doctor` | 调试运维 · 回声诊断 | `operations`（调试与运维） | `/ping` 连通测试与耗时诊断 |

---

## 三、提交新插件（PR 流程）

1. Fork 本仓库，在 `extensions/<你的插件id>/` 下创建插件目录（每个 PR 仅提交一个插件）：
   - `extension.json`（必填：含 `id`、`name`、`version`、`description`、`module`、`capabilities` 等）
   - `index.mjs`（必填：`export default { ... }`）
   - `README.md`（必填：说明功能、用法与访问的网络地址）
   - `LICENSE`（必填：开源协议，如 MIT）
2. **模块归属要求**：`extension.json` 中的 `module` 必须填写对应的控制台模块（如 `overview` / `live` / `persona` 等）；**若不属于现有分类，统一填 `"operations"`（调试与运维）**。详情见 [docs/MODULE_SPEC.md](./docs/MODULE_SPEC.md)。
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
