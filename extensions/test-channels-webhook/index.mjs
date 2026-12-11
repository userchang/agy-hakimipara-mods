/**
 * Webhook 入口（仅测试用） (test-channels-webhook)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-channels-webhook",
  name: "Webhook 入口（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】接收外部自动化系统事件推送的测试占位插件。",
  module: "channels",
  commands: {
    "/test-channels-webhook": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · Webhook 入口] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-channels-webhook",
        module: "channels",
        capsuleLabel: "Webhook 入口",
      }),
    },
  },
};
