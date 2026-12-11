# FluidSynth · AI 编曲工坊 (`fluidsynth-composer`)

让哈基米猫猫在对话中直接调用本机 `fluidsynth` MCP 进行多轨 MIDI 编曲、SoundFont 渲染，并通过授权的发曲工具 (`qq_send_extension_file`) 将音频成品或 MIDI 工程发送到 QQ 群聊或私聊。

## 能力声明与安全边界

- `external-mcp` (`fluidsynth`): 仅在插件启用期间，动态向猫猫运行时沙箱开放 `fluidsynth` MCP 服务；关闭或卸载后立即收回。
- `onebot`: 通过受控发曲路由将成品文件推送到聊天（优先 `upload_group_file` / `upload_private_file`，音频发送失败时可自动降级为 QQ 语音条）。
- `filesystem`: 仅允许读取配置项指定的 `outputDir`（默认 `~/.gemini/antigravity/scratch/fluidsynth-mcp/output`）内的成品文件，严格拒绝符号链接与目录穿越。

## 使用方法

1. 确认本机已配置并可运行 `fluidsynth` MCP。
2. 在插件市场安装并启用本插件，按提示确认所需权限。
3. 在 QQ 私聊或群里对猫猫说：
   - 「帮我编一首 90 BPM 的雨夜治愈钢琴独奏，写好直接发我」
   - `/编曲帮助` 查看快速说明，`/曲目列表` 查看最近生成的文件。
