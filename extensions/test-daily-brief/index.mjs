/**
 * 晨报速览（仅测试用） (test-daily-brief)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-daily-brief",
  name: "晨报速览（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】每日汇总群聊热点、待办与活跃动态的测试占位插件。",
  module: "daily",
  commands: {
    "/test-daily-brief": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 晨报速览] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-daily-brief",
        module: "daily",
        capsuleLabel: "晨报速览",
      }),
    },
  },
};
