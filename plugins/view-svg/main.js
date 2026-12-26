/**
 * SVG 查看器：棋盘格预览、适应窗口 / 100% / 缩放、源码切换
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L12 5l7 14z"/><circle cx="12" cy="5" r="1.5"/><circle cx="5" cy="19" r="1.5"/><circle cx="19" cy="19" r="1.5"/></svg>';

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择 SVG 文件',
      label: 'SVG 矢量图',
      extensions: ['svg'],
      maxBytes: 16 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var src = typeof f.text === 'string' ? f.text : '';
    var natW = 300, natH = 150, scale = 1, fitMode = true, mode = 'preview';

    var v = api.viewer.open({
      title: 'SVG 查看器',
      subtitle: f.name + ' · ' + fmtSize(f.size),
      icon: ICON,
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

    var previewWrap = document.createElement('div');
    previewWrap.style.cssText = 'display:flex;justify-content:center;align-items:center;width:max-content;min-width:100%;min-height:100%;padding:24px;box-sizing:border-box;';
    var img = document.createElement('img');
    img.className = 'pv-img';
    img.draggable = false;
    img.alt = f.name;
    previewWrap.appendChild(img);
    var checker = document.createElement('div');
    checker.className = 'pv-checker';
    checker.style.cssText = 'min-height:100%;';
    checker.appendChild(previewWrap);
    var sourceWrap = document.createElement('pre');
    sourceWrap.className = 'pv-pre';
    sourceWrap.style.display = 'none';
    sourceWrap.textContent = src;
    body.appendChild(checker); body.appendChild(sourceWrap);

    var bPreview = mkBtn('预览', '预览渲染效果', function () { setMode('preview'); });
    var bSource = mkBtn('源码', '查看 SVG 源码', function () { setMode('source'); });
    mkBtn('适应窗口', '缩放至适合窗口', function () { fitMode = true; if (mode !== 'preview') setMode('preview'); applyScale(); });
    mkBtn('100%', '实际大小', function () { fitMode = false; scale = 1; if (mode !== 'preview') setMode('preview'); applyScale(); });
    mkBtn('＋', '放大', function () { fitMode = false; scale = Math.min(16, scale * 1.25); if (mode !== 'preview') setMode('preview'); applyScale(); });
    mkBtn('－', '缩小', function () { fitMode = false; scale = Math.max(0.05, scale / 1.25); if (mode !== 'preview') setMode('preview'); applyScale(); });
    mkBtn('复制源码', '复制 SVG 源码', async function () {
      await api.clipboard.write(src);
      api.notify('已复制 SVG 源码');
    });
    var info = document.createElement('span');
    info.className = 'pv-info';
    bar.appendChild(info);

    function applyScale() {
      if (fitMode && mode === 'preview') {
        var bw = body.clientWidth - 48, bh = body.clientHeight - 48;
        if (bw > 0 && bh > 0) scale = Math.min(1.5, bw / natW, bh / natH) || 1;
      }
      img.style.width = Math.max(1, Math.round(natW * scale)) + 'px';
      img.style.height = 'auto';
      info.textContent = (mode === 'preview')
        ? f.name + ' · ' + natW + '×' + natH + ' · ' + Math.round(scale * 100) + '%'
        : f.name + ' · 源码 · ' + src.split(/\r\n|\r|\n/).length + ' 行';
    }

    function setMode(m) {
      mode = m;
      bPreview.classList.toggle('on', m === 'preview');
      bSource.classList.toggle('on', m === 'source');
      checker.style.display = m === 'preview' ? '' : 'none';
      sourceWrap.style.display = m === 'preview' ? 'none' : '';
      applyScale();
    }

    img.onload = function () {
      natW = img.naturalWidth || 300;
      natH = img.naturalHeight || 150;
      applyScale();
    };
    img.onerror = function () {
      previewWrap.innerHTML = '<div class="pv-msg"><b>无法预览这个 SVG</b>可切换到「源码」查看内容</div>';
      info.textContent = f.name + ' · ' + fmtSize(f.size);
    };
    img.src = f.dataUrl;
    setMode('preview');
    window.addEventListener('resize', function () { if (v.isOpen() && mode === 'preview' && fitMode) applyScale(); });
  }

  api.toolbar.addButton({
    id: 'open-svg',
    title: 'SVG 查看器：打开本地 SVG 文件',
    icon: ICON,
    onClick: open,
  });
})();
