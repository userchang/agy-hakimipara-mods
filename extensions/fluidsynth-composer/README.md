# FluidSynth · AI 编曲工坊 (`fluidsynth-composer`)

内置纯源码 FluidSynth MCP 服务端与控制台环境引导，让哈基米猫猫在 QQ 群或私聊中根据自然语言直接多轨编曲、渲染音频，并通过受控工具（`qq_send_extension_file`）把成品发回到聊天里。

## 版权与开源合规说明

本插件包（及社区市场分发的 ZIP）**仅包含原创纯文本源码**（`index.mjs`、`unzip.mjs`、`mcp/server.py`、`mcp/pyproject.toml`），不随包分发任何第三方二进制文件、`.venv/` 虚拟环境或 `.sf2`/`.sf3` 音色库。

控制台「环境与安装引导」界面中的一键安装按钮均由用户自主触发，并直接从第三方官方开源站点下载到本地运行工作区：

| 组件 | 协议 | 官方来源 |
|---|---|---|
| FluidSynth 合成器 (`v2.6.3`) | **LGPL-2.1** | https://github.com/FluidSynth/fluidsynth/releases |
| MuseScore General 音色库 (`.sf3` / `.sf2`) | **MIT** | https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/ |
| Python `mcp` / `mido` 依赖 | **MIT** | 通过 `uv` 从 PyPI 自动拉取 |
| FFmpeg（可选，仅导出 `.mp3` 时使用） | **LGPL / GPL** | https://ffmpeg.org/download.html |

> 如需在工作区 `soundfonts/` 目录下自行添加其他音色库，请确认您所持有的音色库授权允许个人使用或创作导出。

## 能力声明与安全边界

- `external-mcp` (`fluidsynth`)：仅在插件启用期间动态向猫猫运行时沙箱开放 `fluidsynth` MCP；停用或卸载立即收回。
- `onebot`：通过 `qq_send_extension_file` 投递成品（优先群文件/私聊文件，音频投递失败时可按配置降级为 QQ 语音条）。
- `filesystem`：将 FluidSynth/音色库解压到指定工作区，并将发曲读取严格限制在 `outputDir` 目录内。
- `network`：仅用于在用户主动点击安装按钮时，从官方 URL 拉取开源 FluidSynth 与 `MuseScore_General.sf3`。
- `plugin-config`：在用户主动点击「一键注册 `fluidsynth` MCP」时，安全合并写入 `~/.gemini/config/mcp_config.json`（保留用户已有的其他 MCP 配置）。

## 使用方法

1. 从商店安装并启用本插件，展开「管理与运维 -> 热插拔扩展插件」中本插件详情页的「环境与安装引导」。
2. 根据状态自检依次完成 `uv` 安装、点击下载官方 FluidSynth 引擎、点击下载 MIT 音色库，并点击「一键部署并注册 `fluidsynth` MCP」。
3. 刷新或重启 Antigravity MCP 服务使 `fluidsynth` 挂载生效。
4. 在 QQ 私聊（或关闭 `ownerOnly` 后在群聊）对猫猫说：
   - 「帮我编一首 92 BPM 的雨夜治愈钢琴曲并发过来」
   - `/编曲帮助` 查看快速说明，`/曲目列表` 查看最近生成的文件。
