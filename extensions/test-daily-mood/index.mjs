/**
 * 心情曲线（仅测试用） (test-daily-mood)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-daily-mood",
  name: "心情曲线（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】记录猫猫当日情绪波动与状态曲线的测试占位插件。",
  module: "daily",
  commands: {
    "/test-daily-mood": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 心情曲线] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-daily-mood",
        module: "daily",
        capsuleLabel: "心情曲线",
      }),
    },
  },
};
