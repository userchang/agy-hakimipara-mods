/**
 * 破冰话题（仅测试用） (test-behavior-topic)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-behavior-topic",
  name: "破冰话题（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】冷场时根据群友兴趣自动挑选开场话题的测试占位插件。",
  module: "behavior",
  commands: {
    "/test-behavior-topic": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 破冰话题] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-behavior-topic",
        module: "behavior",
        capsuleLabel: "破冰话题",
      }),
    },
  },
};
