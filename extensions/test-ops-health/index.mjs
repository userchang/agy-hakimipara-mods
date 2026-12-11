/**
 * 巡检探针（仅测试用） (test-ops-health)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-ops-health",
  name: "巡检探针（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】定时探测网关延迟、模型响应与队列积压的测试占位插件。",
  module: "ops",
  commands: {
    "/test-ops-health": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 巡检探针] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-ops-health",
        module: "ops",
        capsuleLabel: "巡检探针",
      }),
    },
  },
};
