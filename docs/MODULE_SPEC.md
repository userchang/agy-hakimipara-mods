# 插件提交与安全规范 (`MODULE_SPEC`)

## 1. 必填文件

```text
extensions/<id>/
├── extension.json
├── index.mjs
├── README.md
└── LICENSE
```

## 2. 控制台所属模块 (`module`)

| `module` 值 | 控制台页面 | 兜底规则 |
|---|---|---|
| `overview` | 运行总览 | — |
| `live` | 实时围观（日常围观） | — |
| `persona` | 猫猫形象 | — |
| `memory` | 长期记忆 | — |
| `social-v2` | 发言模式 | — |
| `slang` | 黑话词库 | — |
| `onboarding` | 机器人接入 | — |
| `sessions` | 群聊与白名单 | — |
| `bilibili` | B站接入 | — |
| `douyin` | 刷抖音 | — |
| `usage` | 令牌与花费 | — |
| `access` | 访问与安全 | — |
| `operations` | **调试与运维** | **未填写或不属于上述模块时一律归入此项** |

## 3. 能力权限 (`capabilities`)

- `network`：`fetch` / `node:http` / `node:https` / `node:net`
- `filesystem`：`node:fs` / `fs/promises`
- `process`：`node:child_process`
- `dynamic-code`：`eval` / `new Function` / `node:vm`
- `plugin-config`：读写宿主配置
- `onebot`：调用 OneBot 扩展接口
- `external-mcp`：申请受控外部 MCP 白名单

若源码使用了某类 API 却未在 `extension.json` 的 `capabilities` 中声明，`npm run check` 会直接拒绝通过。
