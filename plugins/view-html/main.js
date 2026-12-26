/**
 * HTML 文件查看器：预览 / 源码切换、脚本开关、复制源码
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="8 6 3 12 8 18"/><polyline points="16 6 21 12 16 18"/><line x1="13.5" y1="5" x2="10.5" y2="19"/></svg>';

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择 HTML 文件',
      label: 'HTML 文件',
      extensions: ['html', 'htm', 'xhtml'],
      maxBytes: 16 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var settings = {};
    try { settings = await api.settings.get(); } catch (e) { /* ignore */ }
    var allowScripts = settings.allowScripts === true;
    var html = typeof f.text === 'string' ? f.text : '';
    var mode = 'preview';
    var iframe = null;

    var v = api.viewer.open({
      title: 'HTML 查看器',
      subtitle: f.name + ' · ' + fmtSize(f.size),
      icon: ICON,
      onClose: function () { iframe = null; },
    });
    if (!v) return;

    var bar = document.createElement('div'); bar.className = 'pv-bar';
    var body = document.createElement('div'); body.className = 'pv-body';
    v.root.appendChild(bar); v.root.appendChild(body);

    function mkBtn(label, title, fn) {
      var b = document.createElement('button');
      b.className = 'pv-btn'; b.textContent = label; b.title = title || label;
      b.addEventListener('click', fn); bar.appendChild(b); return b;
    }

    var bPreview = mkBtn('预览', '预览渲染效果');
    var bSource = mkBtn('源码', '查看 HTML 源码');
    var bScripts = mkBtn('脚本', '切换是否允许该 HTML 中的脚本执行（仅本次生效）', function () {
      allowScripts = !allowScripts;
      bScripts.textContent = allowScripts ? '脚本：允许' : '脚本：禁止';
      bScripts.classList.toggle('on', allowScripts);
      if (mode === 'preview') renderPreview();
    });
    bScripts.textContent = allowScripts ? '脚本：允许' : '脚本：禁止';
    bScripts.classList.toggle('on', allowScripts);
    mkBtn('复制源码', '复制 HTML 源码到剪贴板', async function () {
      await api.clipboard.write(html);
      api.notify('已复制 HTML 源码');
    });
    var info = document.createElement('span');
    info.className = 'pv-info';
    info.textContent = f.name + ' · ' + fmtSize(f.size);
    bar.appendChild(info);

    function renderPreview() {
      body.innerHTML = '';
      iframe = document.createElement('iframe');
      iframe.className = 'pv-pane';
      iframe.setAttribute('title', f.name);
      iframe.setAttribute('sandbox', allowScripts ? 'allow-scripts' : '');
      iframe.srcdoc = html;
      body.appendChild(iframe);
    }
    function renderSource() {
      iframe = null;
      body.innerHTML = '';
      var pre = document.createElement('pre');
      pre.className = 'pv-pre';
      pre.textContent = html;
      body.appendChild(pre);
    }
    function setMode(m) {
      mode = m;
      bPreview.classList.toggle('on', m === 'preview');
      bSource.classList.toggle('on', m === 'source');
      if (m === 'preview') renderPreview(); else renderSource();
    }
    bPreview.addEventListener('click', function () { setMode('preview'); });
    bSource.addEventListener('click', function () { setMode('source'); });
    setMode('preview');
  }

  api.toolbar.addButton({
    id: 'open-html',
    title: 'HTML 查看器：打开本地 HTML 文件',
    icon: ICON,
    onClick: open,
  });
})();
