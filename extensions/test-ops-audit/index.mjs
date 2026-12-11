/**
 * 审计轨迹（仅测试用） (test-ops-audit)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-ops-audit",
  name: "审计轨迹（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】追踪控制台设置变更与高危操作记录的测试占位插件。",
  module: "ops",
  commands: {
    "/test-ops-audit": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 审计轨迹] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-ops-audit",
        module: "ops",
        capsuleLabel: "审计轨迹",
      }),
    },
  },
};
