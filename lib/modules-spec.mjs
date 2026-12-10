/**
 * 控制台模块分类与权限声明规范 (lib/modules-spec.mjs)
 */

export const FALLBACK_MODULE_ID = 'operations';

export const CONSOLE_MODULES = Object.freeze([
  { id: 'overview', label: '运行总览', group: '日常工作台', description: '总览卡片、快捷工具与状态监控扩展' },
  { id: 'live', label: '实时围观', group: '日常工作台', description: '消息围观、关键词提醒与实时互动扩展（日常围观）' },
  { id: 'persona', label: '猫猫形象', group: '日常工作台', description: '人设互动、趣味签文、表情与形象扩展' },
  { id: 'memory', label: '长期记忆', group: '日常工作台', description: '记忆检索、画像整理与笔记扩展' },
  { id: 'social-v2', label: '发言模式', group: '聊天行为', description: '群聊触发、节奏策略与互动命令扩展' },
  { id: 'slang', label: '黑话词库', group: '聊天行为', description: '词库采集、热梗解释与审查扩展' },
  { id: 'onboarding', label: '机器人接入', group: '接入与频道', description: '协议端辅助与接入诊断扩展' },
  { id: 'sessions', label: '群聊与白名单', group: '接入与频道', description: '群聊管理、会话工具与权限辅助扩展' },
  { id: 'bilibili', label: 'B站接入', group: '接入与频道', description: 'B站视频、动态与互动扩展' },
  { id: 'douyin', label: '刷抖音', group: '接入与频道', description: '抖音浏览、兴趣与日报扩展' },
  { id: 'usage', label: '令牌与花费', group: '管理与运维', description: '用量分析、账单提醒与成本优化扩展' },
  { id: 'access', label: '访问与安全', group: '管理与运维', description: '访问策略、安全审计与防护扩展' },
  { id: 'operations', label: '调试与运维', group: '管理与运维', description: '通用工具、诊断命令及其他未归类扩展（默认兜底模块）' },
]);

export const CONSOLE_MODULE_MAP = Object.freeze(
  Object.fromEntries(CONSOLE_MODULES.map((m) => [m.id, m])),
);

export const MODULE_ALIASES = Object.freeze({
  'daily-watch': 'live',
  watch: 'live',
  observer: 'live',
  'live-watch': 'live',
  roles: 'persona',
  role: 'persona',
  avatar: 'persona',
  mem: 'memory',
  v2: 'social-v2',
  chat: 'social-v2',
  whitelist: 'sessions',
  groups: 'sessions',
  bili: 'bilibili',
  dy: 'douyin',
  ops: 'operations',
  debug: 'operations',
  maintenance: 'operations',
  misc: 'operations',
  other: 'operations',
  general: 'operations',
  tool: 'operations',
});

export const EXTENSION_CAPABILITIES = Object.freeze({
  network: { id: 'network', label: '联网请求', risk: 'medium' },
  filesystem: { id: 'filesystem', label: '读写本地文件', risk: 'high' },
  process: { id: 'process', label: '启动外部进程', risk: 'high' },
  'dynamic-code': { id: 'dynamic-code', label: '动态执行代码', risk: 'high' },
  'plugin-config': { id: 'plugin-config', label: '读取或修改宿主配置', risk: 'medium' },
  onebot: { id: 'onebot', label: '调用 OneBot 扩展接口', risk: 'medium' },
  'external-mcp': { id: 'external-mcp', label: '接入本机外部 MCP 服务', risk: 'high' },
});

export function isKnownConsoleModule(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return Boolean(key && Object.hasOwn(CONSOLE_MODULE_MAP, key));
}

export function normalizeExtensionModule(raw) {
  const rawStr = String(raw || '').trim();
  const key = rawStr.toLowerCase();
  if (key && Object.hasOwn(CONSOLE_MODULE_MAP, key)) {
    const info = CONSOLE_MODULE_MAP[key];
    return { module: info.id, moduleLabel: info.label, fellBack: false, rawModule: rawStr };
  }
  if (key && Object.hasOwn(MODULE_ALIASES, key)) {
    const mapped = MODULE_ALIASES[key];
    const info = CONSOLE_MODULE_MAP[mapped];
    return { module: info.id, moduleLabel: info.label, fellBack: false, rawModule: rawStr };
  }
  const fallback = CONSOLE_MODULE_MAP[FALLBACK_MODULE_ID];
  return { module: fallback.id, moduleLabel: fallback.label, fellBack: true, rawModule: rawStr };
}

export function getModuleLabel(moduleId) {
  return normalizeExtensionModule(moduleId).moduleLabel;
}

export function normalizeCapabilities(rawList) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  const out = [];
  for (const item of rawList) {
    const k = String(item || '').trim().toLowerCase();
    if (!k || !Object.hasOwn(EXTENSION_CAPABILITIES, k) || seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}
