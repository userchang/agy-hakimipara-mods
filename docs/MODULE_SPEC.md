# 插件提交与安全规范 (`MODULE_SPEC`)

## 1. 必填文件

```text
extensions/<id>/
├── extension.json
├── index.mjs
├── README.md
└── LICENSE
```

## 2. 控制台四大模块与胶囊规范 (`module` / `capsuleId` / `capsuleLabel`)

控制台采用 **4 大模块 × 1 插件 1 胶囊** 架构：

| `module` 值 | 模块名称 | 典型职责 | 兜底/别名说明 |
|---|---|---|---|
| `daily` | 日常工作台 | 运行总览、实时围观、猫猫形象、长期记忆及日常效率工具 | 兼容历史模块名 `overview` / `live` / `persona` / `memory` 自动映射 |
| `behavior` | 聊天行为 | 发言模式、黑话词库、接梗互动与聊天节奏 | 兼容历史模块名 `social-v2` / `social-v1` / `slang` 自动映射 |
| `channels` | 接入与频道 | 机器人接入、群聊白名单、多平台频道与外部订阅桥接 | 兼容历史模块名 `onboarding` / `sessions` / `bilibili` / `douyin` / `ncm` 自动映射 |
| `ops` | **管理与运维** | 令牌与花费、访问与安全、诊断运维及默认兜底模块 | **未填写或不属于上述模块时一律自动归入 `ops`**；兼容 `usage` / `access` / `operations` |

`extension.json` 与 `index.mjs` 默认导出对象支持以下胶囊字段：
- `capsuleId`（可选，推荐与 `id` 一致，格式 `^[a-z0-9][a-z0-9-]{1,63}$`）：该插件在控制台路由与侧边栏对应的胶囊标识。
- `capsuleLabel`（可选，建议 2~10 字中文或短英文）：左侧边栏显示的胶囊按钮名称；不填则回退显示 `name`。

> 插件安装并启用后会自动出现在对应模块左侧边栏中（单模块超过 5 项自动折叠，支持长按拖拽排序与抽屉模式）；若用户手动隐藏或停用插件，会统一收纳进侧边栏「已隐藏插件」可折叠栏（无隐藏插件时不显示）。

## 3. 能力权限 (`capabilities` 与 `externalMcp`)

- `network`：`fetch` / `node:http` / `node:https` / `node:net`
- `filesystem`：`node:fs` / `fs/promises`
- `process`：`node:child_process`
- `dynamic-code`：`eval` / `new Function` / `node:vm`
- `plugin-config`：读写宿主配置
- `onebot`：调用 OneBot 扩展接口
- `external-mcp`：申请受控外部 MCP 白名单（须同时在 `extension.json` 的 `externalMcp` 数组列出服务名，禁止 `dsh` / `console`）

若源码使用了某类 API 却未在 `extension.json` 的 `capabilities` 中声明，`npm run check` 会直接拒绝通过。

## 4. `index.mjs` 运行时协议与交互引导 (`setupGuide` / `actions` / 沙箱环境)

- **配置与命令**：支持 `settings`、`defaultConfig`、`commands`、`hooks`（`onMessage` / `onBeforeWake` / `onAfterReply` / `onConfigChange`）。
- **调试动作 (`actions`)**：支持配置可选 `timeoutMs`（整数，范围 `3000`–`180000` ms，默认 `10000` ms），用于下载/初始化等耗时动作；宿主回调参数为 `({ config, payload, extensionDir, log })`。
- **交互式初始化引导 (`setupGuide`)**：插件可导出 `setupGuide({ config, extensionDir, log })`（同步或 `async`），返回结构化对象并在插件胶囊页自动渲染：
  - `title`：引导卡片标题
  - `summary`：总体状态摘要
  - `notice`：授权/合规/前置提示
  - `checks`：环境检查项数组 `{ id, label, status: 'ok' | 'warn' | 'missing' | 'info', detail, actionId?, actionLabel? }`
  - `steps`：分步操作数组 `{ title, detail?, command?, actionId?, actionLabel?, url?, urlLabel? }`
  - `links`：外部参考链接 `{ label, url, license? }`（仅允许 `http://` / `https://` 协议，其他协议会被宿主安全过滤）
- **无密钥沙箱隔离**：宿主默认在剥离所有凭据环境变量的独立子进程中运行扩展，并将 `HOME` / `USERPROFILE` 重定向至独立沙箱目录；如需读取用户真实 `.gemini` 配置目录，应通过 `os.homedir()` 的环境变量回退或提供可配置路径项，并在 `README.md` 与 `setupGuide` 中清晰说明。
