/**
 * 快照备份（仅测试用） (test-ops-backup)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-ops-backup",
  name: "快照备份（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】一键备份白名单、角色卡与记忆库的测试占位插件。",
  module: "ops",
  commands: {
    "/test-ops-backup": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 快照备份] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-ops-backup",
        module: "ops",
        capsuleLabel: "快照备份",
      }),
    },
  },
};
