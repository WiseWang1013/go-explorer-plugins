/**
 * 示例插件：复制为 Markdown 链接
 * 入口代码在浏览器 UI 渲染进程中执行，可用的 api 见 docs/PLUGIN-SPEC.md。
 */
async function copyCurrentTab(api) {
  const settings = Object.assign({ format: 'markdown' }, await api.settings.get());
  const tab = await api.tabs.getActive();
  if (!tab || !tab.url || tab.url === 'about:newtab') {
    api.notify('当前没有可复制的网页');
    return;
  }
  const title = String(tab.title || tab.url).replace(/\s+/g, ' ').trim();
  const url = tab.url;
  let text;
  if (settings.format === 'html') {
    text = '<a href="' + url.replace(/"/g, '&quot;') + '">' + title.replace(/</g, '&lt;') + '</a>';
  } else if (settings.format === 'plain') {
    text = title + ' - ' + url;
  } else {
    text = '[' + title.replace(/([\[\]])/g, '\\$1') + '](' + url.replace(/\)/g, '%29') + ')';
  }
  await api.clipboard.write(text);
  api.notify('已复制：' + (text.length > 52 ? text.slice(0, 52) + '…' : text));
}

api.toolbar.addButton({
  id: 'copy-link',
  title: '复制当前页为 Markdown 链接',
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1.5 1.5"/><path d="M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1.5-1.5"/></svg>',
  onClick: () => copyCurrentTab(api),
});
