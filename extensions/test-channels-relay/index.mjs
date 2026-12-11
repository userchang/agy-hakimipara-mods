/**
 * 跨群中继（仅测试用） (test-channels-relay)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-channels-relay",
  name: "跨群中继（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】用于测试多频道与跨群消息中继归类的占位插件。",
  module: "channels",
  commands: {
    "/test-channels-relay": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 跨群中继] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-channels-relay",
        module: "channels",
        capsuleLabel: "跨群中继",
      }),
    },
  },
};
