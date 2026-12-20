/**
 * 插件模板：最小可用示例
 * 复制整个目录并修改 plugin.json 的 id（必须与目录名一致）、name、version。
 */
api.toolbar.addButton({
  id: 'hello',
  title: '示例按钮：打个招呼',
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h4v3a2 2 0 104 0V3h2a2 2 0 012 2v4h-3a2 2 0 100 4h3v4a2 2 0 01-2 2h-4v-3a2 2 0 10-4 0v3H5a2 2 0 01-2-2v-4h3a2 2 0 100-4H3V5a2 2 0 012-2h4z"/></svg>',
  onClick: async () => {
    const settings = await api.settings.get();
    const tab = await api.tabs.getActive().catch(() => null);
    api.notify((settings.greeting || 'Hello') + (tab && tab.title ? ' · ' + tab.title : ''));
  },
});

api.settings.onChange((settings) => {
  api.notify('设置已更新：' + (settings.greeting || ''));
});
