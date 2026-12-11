import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractZipBuffer } from './unzip.mjs';

const AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.flac'];
const MIDI_EXTS = ['.mid', '.midi'];

const OFFICIAL_URLS = {
  fluidsynthWin64Zip: 'https://github.com/FluidSynth/fluidsynth/releases/download/v2.6.3/fluidsynth-v2.6.3-win10-x64-cpp11.zip',
  fluidsynthReleases: 'https://github.com/FluidSynth/fluidsynth/releases',
  museScoreSf3: 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3',
  museScoreSf2: 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2',
  uvDocs: 'https://docs.astral.sh/uv/getting-started/installation/',
  ffmpegDocs: 'https://ffmpeg.org/download.html',
};

function expandHomeDir(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  if (value === '~') return os.homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) {
    return path.join(os.homedir(), value.slice(2));
  }
  return path.resolve(value);
}

function resolveRuntimeDir(config) {
  const custom = expandHomeDir(config?.runtimeDir);
  if (custom) return custom;
  const legacyDir = path.join(os.homedir(), '.gemini', 'antigravity', 'scratch', 'fluidsynth-mcp');
  if (fs.existsSync(legacyDir)) return legacyDir;
  return path.join(os.homedir(), '.gemini', 'agy-hakimipara', 'fluidsynth-runtime');
}

function resolveOutputDir(config) {
  const custom = expandHomeDir(config?.outputDir);
  if (custom) return custom;
  return path.join(resolveRuntimeDir(config), 'output');
}

function resolveMcpConfigPath() {
  const override = String(process.env.HAKIMI_MCP_CONFIG_PATH || '').trim();
  if (override) return path.resolve(override);
  return path.join(os.homedir(), '.gemini', 'config', 'mcp_config.json');
}

function resolveBundledMcpDir(extensionDir = '') {
  if (extensionDir) {
    const candidate = path.join(extensionDir, 'mcp');
    if (fs.existsSync(path.join(candidate, 'server.py'))) return candidate;
  }
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const cleanDir = moduleDir.replace(/[\\/]\.hakimi-cache[\\/][^\\/]+$/, '');
  const candidate = path.join(cleanDir, 'mcp');
  if (fs.existsSync(path.join(candidate, 'server.py'))) return candidate;
  return path.join(moduleDir, 'mcp');
}

function findExecutableOnPath(names, extraDirs = []) {
  const dirs = [];
  for (const d of extraDirs) {
    if (d) dirs.push(d);
  }
  const envPath = String(process.env.PATH || '');
  for (const part of envPath.split(path.delimiter)) {
    const trimmed = part.trim();
    if (trimmed) dirs.push(trimmed);
  }
  for (const dir of dirs) {
    for (const name of names) {
      const full = path.join(dir, name);
      try {
        if (fs.existsSync(full) && fs.statSync(full).isFile()) return full;
      } catch {}
    }
  }
  return '';
}

function findFileRecursive(rootDir, targetNames, maxDepth = 4) {
  if (!rootDir || !fs.existsSync(rootDir) || maxDepth < 0) return '';
  const want = new Set(targetNames.map((n) => n.toLowerCase()));
  let entries = [];
  try {
    entries = fs.readdirSync(rootDir, { withFileTypes: true });
  } catch {
    return '';
  }
  for (const ent of entries) {
    if (ent.isFile() && want.has(ent.name.toLowerCase())) {
      return path.join(rootDir, ent.name);
    }
  }
  if (maxDepth > 0) {
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      const hit = findFileRecursive(path.join(rootDir, ent.name), targetNames, maxDepth - 1);
      if (hit) return hit;
    }
  }
  return '';
}

function findSoundfonts(sfDir) {
  if (!sfDir || !fs.existsSync(sfDir)) return [];
  const out = [];
  for (const name of fs.readdirSync(sfDir)) {
    const ext = path.extname(name).toLowerCase();
    if (ext !== '.sf2' && ext !== '.sf3') continue;
    const full = path.join(sfDir, name);
    try {
      const st = fs.statSync(full);
      if (st.isFile() && st.size > 0) {
        out.push({ name, ext, sizeBytes: st.size, path: full });
      }
    } catch {}
  }
  return out;
}

function readFluidSynthMcpEntry() {
  const cfgPath = resolveMcpConfigPath();
  if (!fs.existsSync(cfgPath)) return { cfgPath, configured: false, entry: null };
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const entry = parsed?.mcpServers?.fluidsynth || null;
    return { cfgPath, configured: Boolean(entry), entry };
  } catch {
    return { cfgPath, configured: false, entry: null };
  }
}

function inspectEnvironment({ config, extensionDir = '' }) {
  const runtimeDir = resolveRuntimeDir(config);
  const binDir = path.join(runtimeDir, 'bin', 'fluidsynth');
  const sfDir = path.join(runtimeDir, 'soundfonts');
  const outDir = resolveOutputDir(config);
  const bundledMcpDir = resolveBundledMcpDir(extensionDir);

  const uvBin = findExecutableOnPath(
    process.platform === 'win32' ? ['uv.exe', 'uv'] : ['uv'],
    [
      path.join(os.homedir(), '.local', 'bin'),
      path.join(os.homedir(), '.cargo', 'bin'),
    ],
  );
  const localFluidSynth = findFileRecursive(binDir, ['fluidsynth.exe', 'fluidsynth'], 4);
  const fluidSynthBin = localFluidSynth || findExecutableOnPath(
    process.platform === 'win32' ? ['fluidsynth.exe', 'fluidsynth'] : ['fluidsynth'],
  );
  const soundfonts = findSoundfonts(sfDir);
  const ffmpegBin = findExecutableOnPath(
    process.platform === 'win32' ? ['ffmpeg.exe', 'ffmpeg'] : ['ffmpeg'],
  );
  const mcpInfo = readFluidSynthMcpEntry();
  const bundledReady = fs.existsSync(path.join(bundledMcpDir, 'server.py'));

  return {
    runtimeDir,
    binDir,
    sfDir,
    outputDir: outDir,
    bundledMcpDir,
    bundledReady,
    uvBin,
    fluidSynthBin,
    soundfonts,
    ffmpegBin,
    mcpConfigPath: mcpInfo.cfgPath,
    mcpConfigured: mcpInfo.configured,
    allRequiredReady: Boolean(uvBin && fluidSynthBin && soundfonts.length > 0 && mcpInfo.configured),
  };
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
    } catch {}
  }
  entries.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return entries.slice(0, Math.max(1, Number(limit) || 10));
}

export default {
  id: 'fluidsynth-composer',
  name: 'FluidSynth · AI 编曲工坊',
  version: '1.1.0',
  description: '内置纯源码 FluidSynth MCP 服务与可视化一键环境初始化引导，自动从官方开源源获取引擎与 MIT 音色库，支持猫猫编曲后直接发送到 QQ 群或私聊。',
  module: 'daily',
  capabilities: ['external-mcp', 'onebot', 'filesystem', 'network', 'plugin-config'],
  externalMcp: ['fluidsynth'],
  settings: [
    {
      key: 'runtimeDir',
      label: '编曲运行工作区',
      type: 'text',
      default: '',
      placeholder: '留空自动使用内置目录（或已有本机 fluidsynth-mcp）',
      description: '存放解压后的 FluidSynth、下载的开源音色库与 deployed MCP 脚本。',
    },
    {
      key: 'outputDir',
      label: '编曲产物目录',
      type: 'text',
      default: '',
      placeholder: '留空默认 <runtimeDir>/output',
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

  setupGuide({ config, extensionDir }) {
    const env = inspectEnvironment({ config, extensionDir });
    const win64 = process.platform === 'win32' && process.arch === 'x64';
    return {
      title: 'FluidSynth 编曲运行环境与合规安装引导',
      summary: env.allRequiredReady
        ? '全部核心依赖已就绪！现在即可直接在 QQ 私聊或群里让猫猫创作并发送音乐。'
        : '本插件仅随包附带原创 MCP 纯源码，请通过下方一键按钮从第三方官方源拉取 FluidSynth 引擎与开源音色库后注册 MCP。',
      notice: '版权提示：本插件包不包含任何第三方二进制、FFmpeg 或商业 .sf2 音色库。点击安装按钮将直接从官方开源站点拉取 FluidSynth (LGPL-2.1) 与 MuseScore_General (MIT)；如需自行放置其他音色库，请确保拥有合法授权。',
      checks: [
        {
          id: 'uv',
          label: 'uv / Python 运行器',
          status: env.uvBin ? 'ok' : 'missing',
          detail: env.uvBin || '未检测到 uv，请先按第 1 步安装 uv',
        },
        {
          id: 'fluidsynth',
          label: 'FluidSynth 合成器 (LGPL-2.1)',
          status: env.fluidSynthBin ? 'ok' : 'missing',
          detail: env.fluidSynthBin || '尚未安装（可在下方点击从 GitHub 官方 Release 拉取）',
          actionId: env.fluidSynthBin ? '' : (win64 ? 'installFluidSynth' : ''),
          actionLabel: '一键下载 Win64 引擎',
        },
        {
          id: 'soundfont',
          label: 'SoundFont 音色库 (.sf2 / .sf3)',
          status: env.soundfonts.length > 0 ? 'ok' : 'missing',
          detail: env.soundfonts.length > 0
            ? env.soundfonts.map((s) => `${s.name} (${(s.sizeBytes / 1024 / 1024).toFixed(1)} MB)`).join('、')
            : `目录 ${env.sfDir} 暂无音色库，推荐点击安装 MuseScore_General.sf3 (~38MB, MIT)`,
          actionId: env.soundfonts.length > 0 ? '' : 'installSoundfont',
          actionLabel: '下载开源音色库 (.sf3)',
        },
        {
          id: 'mcp',
          label: 'Antigravity MCP 注册 (fluidsynth)',
          status: env.mcpConfigured ? 'ok' : 'missing',
          detail: env.mcpConfigured
            ? `已配置于 ${env.mcpConfigPath}`
            : `尚未写入 ${env.mcpConfigPath}`,
          actionId: 'registerMcp',
          actionLabel: env.mcpConfigured ? '重新部署并同步 MCP' : '一键注册 fluidsynth MCP',
        },
        {
          id: 'ffmpeg',
          label: 'FFmpeg（可选 · 导出 MP3）',
          status: env.ffmpegBin ? 'ok' : 'warn',
          detail: env.ffmpegBin || '未检测到（无 FFmpeg 时仍可正常导出 .wav 与 .mid，可选安装）',
        },
      ],
      steps: [
        {
          title: '安装 uv（Python MCP 依赖管理工具，已装可跳过）',
          detail: 'Windows PowerShell 可用官方安装命令或 winget，装好后重开终端或控制台生效。',
          command: 'winget install --id=astral-sh.uv -e',
          url: OFFICIAL_URLS.uvDocs,
          urlLabel: 'uv 官方安装文档',
        },
        {
          title: '从官方源获取 FluidSynth 合成器',
          detail: win64
            ? '点击下方按钮直接从 GitHub 官方 Release 下载并解压 fluidsynth v2.6.3 (win10-x64)；macOS/Linux 可手动安装。'
            : '非 Windows x64 环境请使用系统包管理器安装：macOS 执行 brew install fluid-synth；Debian/Ubuntu 执行 sudo apt install fluidsynth。',
          actionId: win64 ? 'installFluidSynth' : '',
          actionLabel: env.fluidSynthBin ? '重新下载并更新 FluidSynth' : '一键从官方下载 FluidSynth (Win64)',
          url: OFFICIAL_URLS.fluidsynthReleases,
          urlLabel: 'FluidSynth 官方 Releases',
        },
        {
          title: '下载开源音色库 MuseScore_General (MIT)',
          detail: '默认一键下载官方轻量化 .sf3 (~38MB)，也可用右侧链接手动下载无损 .sf2 (~206MB) 放入 soundfonts 目录。',
          actionId: 'installSoundfont',
          actionLabel: env.soundfonts.length > 0 ? '补装/重下 MuseScore_General.sf3' : '一键下载 MuseScore_General.sf3 (~38MB)',
          url: OFFICIAL_URLS.museScoreSf2,
          urlLabel: '手动下载无损 .sf2 (~206MB)',
        },
        {
          title: '部署内置 MCP 脚本并写入 Antigravity 配置',
          detail: '将插件内置的纯源码 mcp/server.py 与 pyproject.toml 部署到工作区，并安全合并注册到 mcp_config.json（注册后请刷新或重启 Antigravity MCP）。',
          actionId: 'registerMcp',
          actionLabel: '一键部署并注册 fluidsynth MCP',
        },
      ],
      links: [
        { label: 'FluidSynth 官方仓库', url: OFFICIAL_URLS.fluidsynthReleases, license: 'LGPL-2.1' },
        { label: 'MuseScore General 音色库 (.sf3)', url: OFFICIAL_URLS.museScoreSf3, license: 'MIT' },
        { label: 'uv 官方文档', url: OFFICIAL_URLS.uvDocs, license: 'MIT / Apache-2.0' },
        { label: 'FFmpeg 官方下载', url: OFFICIAL_URLS.ffmpegDocs, license: 'LGPL / GPL' },
      ],
    };
  },

  getFileSendPolicy({ config }) {
    const outputDir = resolveOutputDir(config);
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
    const outputDir = resolveOutputDir(config);
    const delivery = String(config?.defaultDelivery || 'file') === 'voice' ? 'voice' : 'file';
    const extra = String(config?.extraStylePrompt || '').trim();
    const lines = [
      '已启用【FluidSynth · AI 编曲工坊】插件：当对话请求你作曲、编曲、生成配乐/MIDI/BGM 并发送时，可按以下流程直接完成：',
      '1. 先用 read_file 读取 fluidsynth MCP 的工具 schema（位于 ~/.gemini/antigravity/mcp/fluidsynth/compose_and_render.json，若需查音色也可看 list_gm_instruments.json / list_soundfont_presets.json），再通过 call_mcp_tool 调用 ServerName="fluidsynth"、ToolName="compose_and_render" 生成音频（若无 ffmpeg 可设 export_mp3: false, export_wav: true；有 ffmpeg 推荐 export_mp3: true）。',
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
      const outputDir = resolveOutputDir(config);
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
      description: '检测 uv、FluidSynth、开源音色库、FFmpeg 与 MCP 配置状态',
      run: async ({ config, extensionDir }) => {
        const env = inspectEnvironment({ config, extensionDir });
        const tracks = fs.existsSync(env.outputDir) ? listRenderedTracks(env.outputDir, 50) : [];
        return {
          ok: true,
          message: [
            `uv: ${env.uvBin ? '就绪' : '缺失'}`,
            `FluidSynth: ${env.fluidSynthBin ? '就绪' : '缺失'}`,
            `音色库: ${env.soundfonts.length} 个`,
            `FFmpeg: ${env.ffmpegBin ? '就绪' : '未装(可选)'}`,
            `MCP 配置: ${env.mcpConfigured ? '已注册' : '未注册'}`,
            `已有曲目: ${tracks.length} 个`,
          ].join(' · '),
          data: {
            ...env,
            trackCount: tracks.length,
          },
        };
      },
    },
    installFluidSynth: {
      label: '从官方下载 FluidSynth (Win64)',
      description: '从 FluidSynth GitHub 官方 Release 拉取 v2.6.3 win10-x64 并解压到工作区',
      timeoutMs: 180_000,
      run: async ({ config, extensionDir }) => {
        if (process.platform !== 'win32' || process.arch !== 'x64') {
          return {
            ok: false,
            error: `当前平台 (${process.platform}/${process.arch}) 暂不支持一键二进制解压，请使用系统包管理器安装：macOS 运行 brew install fluid-synth；Ubuntu/Debian 运行 sudo apt install fluidsynth。`,
          };
        }
        const env = inspectEnvironment({ config, extensionDir });
        const resp = await fetch(OFFICIAL_URLS.fluidsynthWin64Zip, { redirect: 'follow' });
        if (!resp.ok) {
          throw new Error(`下载 FluidSynth 官方包失败: HTTP ${resp.status}`);
        }
        const ab = await resp.arrayBuffer();
        const zipBuf = Buffer.from(ab);
        if (zipBuf.length < 10_000 || zipBuf.length > 100 * 1024 * 1024) {
          throw new Error(`下载包体积异常 (${zipBuf.length} bytes)`);
        }
        const targetSubDir = path.join(env.binDir, 'fluidsynth-v2.6.3-win10-x64-cpp11');
        const extracted = extractZipBuffer(zipBuf, targetSubDir);
        const exePath = findFileRecursive(targetSubDir, ['fluidsynth.exe'], 4);
        if (!exePath) {
          throw new Error('解压完成但未在官方压缩包中找到 fluidsynth.exe');
        }
        return {
          ok: true,
          message: `已从官方源解压 FluidSynth v2.6.3 (${extracted.length} 个文件)`,
          exePath,
          binDir: env.binDir,
        };
      },
    },
    installSoundfont: {
      label: '下载 MuseScore_General.sf3 (MIT)',
      description: '从 MuseScore 官方 OSUOSL 镜像下载开源 MIT 音色库 (.sf3, ~38MB)',
      timeoutMs: 240_000,
      run: async ({ config, extensionDir }) => {
        const env = inspectEnvironment({ config, extensionDir });
        fs.mkdirSync(env.sfDir, { recursive: true });
        const targetPath = path.join(env.sfDir, 'MuseScore_General.sf3');
        const tempPath = `${targetPath}.part`;

        const resp = await fetch(OFFICIAL_URLS.museScoreSf3, { redirect: 'follow' });
        if (!resp.ok) {
          throw new Error(`下载 MuseScore_General.sf3 失败: HTTP ${resp.status}`);
        }
        const ab = await resp.arrayBuffer();
        const buf = Buffer.from(ab);
        if (buf.length < 1024 * 1024 || buf.length > 250 * 1024 * 1024) {
          throw new Error(`音色库文件体积异常 (${buf.length} bytes)`);
        }
        const riff = buf.subarray(0, 4).toString('ascii');
        const sfbk = buf.subarray(8, 12).toString('ascii');
        if (riff !== 'RIFF' || sfbk !== 'sfbk') {
          throw new Error('下载内容不是有效的 SoundFont (RIFF/sfbk) 文件');
        }

        fs.writeFileSync(tempPath, buf);
        fs.renameSync(tempPath, targetPath);
        return {
          ok: true,
          message: `已下载开源音色库 MuseScore_General.sf3 (${(buf.length / 1024 / 1024).toFixed(1)} MB, MIT)`,
          path: targetPath,
          sizeBytes: buf.length,
        };
      },
    },
    registerMcp: {
      label: '一键部署并注册 fluidsynth MCP',
      description: '复制插件内置 pure-source MCP 脚本至工作区，并写入 Antigravity mcp_config.json',
      timeoutMs: 15_000,
      run: async ({ config, extensionDir }) => {
        const env = inspectEnvironment({ config, extensionDir });
        const srcServer = path.join(env.bundledMcpDir, 'server.py');
        const srcPyproj = path.join(env.bundledMcpDir, 'pyproject.toml');
        if (!fs.existsSync(srcServer) || !fs.existsSync(srcPyproj)) {
          throw new Error(`插件内置 MCP 源码缺失: ${env.bundledMcpDir}`);
        }

        const mcpTargetDir = path.join(env.runtimeDir, 'mcp');
        fs.mkdirSync(mcpTargetDir, { recursive: true });
        fs.mkdirSync(env.binDir, { recursive: true });
        fs.mkdirSync(env.sfDir, { recursive: true });
        fs.mkdirSync(env.outputDir, { recursive: true });
        fs.copyFileSync(srcServer, path.join(mcpTargetDir, 'server.py'));
        fs.copyFileSync(srcPyproj, path.join(mcpTargetDir, 'pyproject.toml'));

        const cfgPath = env.mcpConfigPath;
        fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
        let rootCfg = {};
        if (fs.existsSync(cfgPath)) {
          const raw = fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, '').trim();
          if (raw) {
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              throw new Error(`现有 ${cfgPath} 顶层不是 JSON 对象，已中止写入以防覆盖`);
            }
            rootCfg = parsed;
          }
        }
        const prevServers = rootCfg.mcpServers && typeof rootCfg.mcpServers === 'object' && !Array.isArray(rootCfg.mcpServers)
          ? { ...rootCfg.mcpServers }
          : {};

        prevServers.fluidsynth = {
          command: env.uvBin || 'uv',
          args: ['--directory', mcpTargetDir, 'run', 'server.py'],
          env: {
            FLUIDSYNTH_BIN_DIR: env.binDir,
            FLUIDSYNTH_SOUNDFONTS_DIR: env.sfDir,
            FLUIDSYNTH_OUTPUT_DIR: env.outputDir,
          },
        };
        const nextCfg = { ...rootCfg, mcpServers: prevServers };
        const tmpCfgPath = `${cfgPath}.tmp`;
        fs.writeFileSync(tmpCfgPath, `${JSON.stringify(nextCfg, null, 2)}\n`, 'utf8');
        fs.renameSync(tmpCfgPath, cfgPath);

        return {
          ok: true,
          message: '已部署内置 MCP 脚本并更新 mcp_config.json（首次注册或路径变更后，请在 Antigravity 刷新 MCP 服务）',
          mcpConfigPath: cfgPath,
          mcpTargetDir,
          uvCommand: env.uvBin || 'uv',
          outputDir: env.outputDir,
        };
      },
    },
    listTracks: {
      label: '刷新最近曲目',
      description: '列出产物目录内最近生成的音频与 MIDI 作品',
      run: async ({ config }) => {
        const outputDir = resolveOutputDir(config);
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
