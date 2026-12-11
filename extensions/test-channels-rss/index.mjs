/**
 * RSS 订阅源（仅测试用） (test-channels-rss)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-channels-rss",
  name: "RSS 订阅源（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】聚合博客、新闻与更新推送的测试占位插件。",
  module: "channels",
  commands: {
    "/test-channels-rss": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · RSS 订阅源] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-channels-rss",
        module: "channels",
        capsuleLabel: "RSS 订阅源",
      }),
    },
  },
};
