/**
 * 快捷便签（仅测试用） (test-daily-notes)
 * 【仅测试用】用于验证插件商店四模块分类、安装/卸载、无密钥沙箱运行与侧边栏交互。
 */
export default {
  id: "test-daily-notes",
  name: "快捷便签（仅测试用）",
  version: '1.0.0',
  description: "【仅测试用】随时记录临时灵感与工作台备忘的测试占位插件。",
  module: "daily",
  commands: {
    "/test-daily-notes": async ({ args }) => ({
      handled: true,
      reply: "[仅测试用 · 快捷便签] 收到测试指令" + (args ? `：${args}` : ''),
    }),
  },
  actions: {
    preview: {
      label: '预览测试输出',
      run: async () => ({
        ok: true,
        testOnly: true,
        id: "test-daily-notes",
        module: "daily",
        capsuleLabel: "快捷便签",
      }),
    },
  },
};
