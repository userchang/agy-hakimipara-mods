/**
 * 接梗雷达（仅测试用） (test-behavior-meme)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-behavior-meme",
  name: "接梗雷达（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】识别热门梗句与上下文反差并辅助接梗的测试占位插件。",
  module: "behavior",
  commands: {
    "/test-behavior-meme": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 接梗雷达] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-behavior-meme",
        module: "behavior",
        capsuleLabel: "接梗雷达",
      }),
    },
  },
};
