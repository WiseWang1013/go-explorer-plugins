/**
 * PDF 阅读器：使用 Chromium 内置 PDF 引擎在查看器中打开本地 PDF
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h8l4 4v16H6z"/><path d="M14 2v4h4"/><path d="M9 13h6M9 17h4"/></svg>';

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择 PDF 文件',
      label: 'PDF 文档',
      extensions: ['pdf'],
      maxBytes: 100 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var blobUrl = '';
    var v = api.viewer.open({
      title: 'PDF 阅读器',
      subtitle: f.name + ' · ' + fmtSize(f.size),
      icon: ICON,
      onClose: function () { if (blobUrl) { try { URL.revokeObjectURL(blobUrl); } catch (e) {} blobUrl = ''; } },
    });
    if (!v) return;

    var bar = document.createElement('div'); bar.className = 'pv-bar';
    var tip = document.createElement('span');
    tip.className = 'pv-info';
    tip.style.marginLeft = '0';
    tip.textContent = '由内置 PDF 阅读器渲染 · 可翻页、缩放、搜索与下载';
    bar.appendChild(tip);
    var body = document.createElement('div'); body.className = 'pv-body';
    v.root.appendChild(bar); v.root.appendChild(body);

    var loading = document.createElement('div');
    loading.className = 'pv-msg';
    loading.textContent = '正在载入 PDF…';
    body.appendChild(loading);

    try {
      var res = await fetch(f.dataUrl);
      var blob = await res.blob();
      blobUrl = URL.createObjectURL(blob);
      var frame = document.createElement('iframe');
      frame.className = 'pv-pane';
      frame.setAttribute('title', f.name);
      frame.src = blobUrl;
      body.innerHTML = '';
      body.appendChild(frame);
    } catch (e) {
      loading.innerHTML = '<b>无法打开这个 PDF</b>' + String((e && e.message) || e);
    }
  }

  api.toolbar.addButton({
    id: 'open-pdf',
    title: 'PDF 阅读器：打开本地 PDF 文件',
    icon: ICON,
    onClick: open,
  });
})();
