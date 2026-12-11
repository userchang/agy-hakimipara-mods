import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_OUTPUT_DIR = '~/.gemini/antigravity/scratch/fluidsynth-mcp/output';
const AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.flac'];
const MIDI_EXTS = ['.mid', '.midi'];

function expandHomeDir(raw) {
  const value = String(raw || '').trim() || DEFAULT_OUTPUT_DIR;
  if (value === '~') return os.homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) {
    return path.join(os.homedir(), value.slice(2));
  }
  return path.resolve(value);
}

function listRenderedTracks(outputDir, limit = 10) {
  if (!outputDir || !fs.existsSync(outputDir)) return [];
  const allowed = new Set([...AUDIO_EXTS, ...MIDI_EXTS]);
  const entries = [];
  for (const name of fs.readdirSync(outputDir)) {
    const ext = path.extname(name).toLowerCase();
    if (!allowed.has(ext)) continue;
    const fullPath = path.join(outputDir, name);
    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) continue;
      entries.push({
        name,
        ext,
        filePath: fullPath,
        sizeBytes: stat.size,
        mtimeMs: stat.mtimeMs,
        updatedAt: new Date(stat.mtimeMs).toISOString(),
      });
    } catch {
      // Ignore unreadable files in listing
    }
  }
  entries.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return entries.slice(0, Math.max(1, Number(limit) || 10));
}

function hasFluidSynthMcpConfig() {
  const cfgPath = path.join(os.homedir(), '.gemini', 'config', 'mcp_config.json');
  if (!fs.existsSync(cfgPath)) return false;
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return Boolean(parsed?.mcpServers?.fluidsynth);
  } catch {
    return false;
  }
}

export default {
  id: 'fluidsynth-composer',
  name: 'FluidSynth · AI 编曲工坊',
  version: '1.0.0',
  description: '授权猫猫调用本机 FluidSynth MCP 进行多轨 MIDI 编曲并渲染音频，然后直接将成品发送到 QQ 群或私聊。',
  module: 'daily',
  capabilities: ['external-mcp', 'onebot', 'filesystem'],
  externalMcp: ['fluidsynth'],
  settings: [
    {
      key: 'outputDir',
      label: '编曲产物目录',
      type: 'text',
      default: DEFAULT_OUTPUT_DIR,
      description: 'FluidSynth MCP 输出音频与 MIDI 的本地目录，发曲时仅允许读取此目录内的成品。',
    },
    {
      key: 'defaultDelivery',
      label: '默认发送方式',
      type: 'select',
      default: 'file',
      options: [
        { value: 'file', label: '群文件 / 私聊文件（推荐，失败自动转语音）' },
        { value: 'voice', label: '直接作为 QQ 语音条发送' },
      ],
      description: '群文件或私聊文件能保留立体声与高音质；选 file 时若群端不支持文件也会自动降级语音。',
    },
    {
      key: 'fallbackToVoice',
      label: '文件发送失败时降级为语音',
      type: 'boolean',
      default: true,
      description: '当 upload_group_file / upload_private_file 失败时，自动改用 QQ 语音条发送音频。',
    },
    {
      key: 'sendMidi',
      label: '允许同时发送 MIDI 工程',
      type: 'boolean',
      default: false,
      description: '开启后允许把 .mid / .midi 工程文件也通过发曲工具送到聊天里。',
    },
    {
      key: 'ownerOnly',
      label: '仅限主人触发编曲与发曲',
      type: 'boolean',
      default: true,
      description: '默认开启。开启后只有主人私聊或主人触发的会话可使用本机编曲 MCP 与发曲通道。',
    },
    {
      key: 'maxPerHour',
      label: '每小时发曲上限',
      type: 'number',
      default: 6,
      min: 1,
      max: 30,
      description: '单小时最多发送成品曲目数（1-30），防止高频刷屏或误触发。',
    },
    {
      key: 'extraStylePrompt',
      label: '编曲风格偏好补充',
      type: 'textarea',
      default: '',
      description: '可选：补充你希望猫猫偏好的音色、BPM 范围、氛围或避坑说明。',
    },
  ],

  getFileSendPolicy({ config }) {
    const outputDir = expandHomeDir(config?.outputDir);
    const allowedExts = config?.sendMidi ? [...AUDIO_EXTS, ...MIDI_EXTS] : [...AUDIO_EXTS];
    const maxPerHour = Math.max(1, Math.min(30, Number(config?.maxPerHour) || 6));
    return {
      allowedDirs: [outputDir],
      allowedExts,
      maxBytes: 20 * 1024 * 1024,
      ownerOnly: config?.ownerOnly !== false,
      fallbackToVoice: config?.fallbackToVoice !== false,
      maxPerHour,
    };
  },

  promptRule({ config, isOwner }) {
    const ownerOnly = config?.ownerOnly !== false;
    if (ownerOnly && !isOwner) return '';
    const outputDir = expandHomeDir(config?.outputDir);
    const delivery = String(config?.defaultDelivery || 'file') === 'voice' ? 'voice' : 'file';
    const extra = String(config?.extraStylePrompt || '').trim();
    const lines = [
      '已启用【FluidSynth · AI 编曲工坊】插件：当对话请求你作曲、编曲、生成配乐/MIDI/BGM 并发送时，可按以下流程直接完成：',
      '1. 先用 read_file 读取 fluidsynth MCP 的工具 schema（位于 ~/.gemini/antigravity/mcp/fluidsynth/compose_and_render.json，若需查音色也可看 list_gm_instruments.json / list_soundfont_presets.json），再通过 call_mcp_tool 调用 ServerName="fluidsynth"、ToolName="compose_and_render" 生成音频（推荐 export_mp3: true、export_wav: false 或按需导出）。',
      `2. 确认返回结果中的 mp3_path / wav_path / midi_path 位于授权产物目录内：${outputDir}`,
      `3. 调用 qq_send_extension_file 发送成品：extensionId="fluidsynth-composer"，filePath 填渲染得到的音频路径，name 填可读文件名（如 cat_lofi.mp3），delivery 默认用 "${delivery}"。`,
      '4. 发送完成后用简短自然的猫猫语气介绍曲名、调性/配器与创作灵感，不要输出内部路径或技术字段。',
    ];
    if (extra) {
      lines.push(`用户风格偏好补充：${extra.slice(0, 300)}`);
    }
    return lines.join('\n');
  },

  commands: {
    '/编曲帮助': async ({ config }) => {
      const delivery = String(config?.defaultDelivery || 'file') === 'voice' ? '语音条' : '文件直传';
      return {
        handled: true,
        reply: [
          '🎼 FluidSynth · AI 编曲工坊已就绪！',
          '直接对猫猫说你想听的风格（例如：「帮我编一首 92 BPM 的雨夜治愈钢琴曲并发到群里」），猫猫会自动调用本机 FluidSynth MCP 作曲、渲染并发送到聊天中。',
          `当前设置：默认发送方式「${delivery}」· 仅主人触发=${config?.ownerOnly !== false ? '开启' : '关闭'}`,
          '可用快捷指令：/曲目列表 查看最近渲染成品',
        ].join('\n'),
      };
    },
    '/曲目列表': async ({ config }) => {
      const outputDir = expandHomeDir(config?.outputDir);
      const tracks = listRenderedTracks(outputDir, 6);
      if (!tracks.length) {
        return {
          handled: true,
          reply: '🎵 编曲产物目录里还没有作品喵～试着跟猫猫说「写一首轻快的八音盒曲子发过来」吧！',
        };
      }
      const lines = tracks.map((t, idx) => `${idx + 1}. ${t.name} (${(t.sizeBytes / 1024).toFixed(1)} KB)`);
      return {
        handled: true,
        reply: `🎼 最近渲染的曲目（${tracks.length} 首）：\n${lines.join('\n')}`,
      };
    },
  },

  actions: {
    checkEnv: {
      label: '检查本机 FluidSynth 环境',
      description: '检测 ~/.gemini/config/mcp_config.json 是否配置 fluidsynth，并统计产物目录文件数',
      run: async ({ config }) => {
        const outputDir = expandHomeDir(config?.outputDir);
        const dirExists = fs.existsSync(outputDir);
        const tracks = dirExists ? listRenderedTracks(outputDir, 50) : [];
        const mcpReady = hasFluidSynthMcpConfig();
        return {
          ok: true,
          message: `FluidSynth MCP 配置: ${mcpReady ? '已发现' : '未在 ~/.gemini/config/mcp_config.json 找到'}；产物目录: ${dirExists ? '存在' : '尚未创建'}；已有曲目文件 ${tracks.length} 个。`,
          data: {
            mcpConfigured: mcpReady,
            outputDir,
            outputDirExists: dirExists,
            trackCount: tracks.length,
          },
        };
      },
    },
    listTracks: {
      label: '刷新最近曲目',
      description: '列出产物目录内最近生成的音频与 MIDI 作品',
      run: async ({ config }) => {
        const outputDir = expandHomeDir(config?.outputDir);
        const tracks = listRenderedTracks(outputDir, 10);
        return {
          ok: true,
          message: tracks.length ? `已扫描到 ${tracks.length} 个最新曲目文件` : '产物目录暂无可发送曲目',
          data: {
            outputDir,
            tracks: tracks.map((t) => ({
              name: t.name,
              ext: t.ext,
              sizeBytes: t.sizeBytes,
              updatedAt: t.updatedAt,
            })),
          },
        };
      },
    },
  },
};
