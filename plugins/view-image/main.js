/**
 * 图片查看器：适应窗口 / 100% / 缩放、棋盘格背景、尺寸与大小信息
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-6 6-2-2-5 5"/></svg>';

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择图片',
      label: '图片文件',
      extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'avif'],
      maxBytes: 48 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var natW = 0, natH = 0, scale = 1, fitMode = true;

    var v = api.viewer.open({
      title: '图片查看器',
      subtitle: f.name + ' · ' + fmtSize(f.size),
      icon: ICON,
    });
    if (!v) return;

    var bar = document.createElement('div'); bar.className = 'pv-bar';
    var body = document.createElement('div'); body.className = 'pv-body pv-checker';
    v.root.appendChild(bar); v.root.appendChild(body);

    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;justify-content:center;align-items:center;width:max-content;min-width:100%;min-height:100%;padding:24px;box-sizing:border-box;';
    var img = document.createElement('img');
    img.className = 'pv-img';
    img.draggable = false;
    img.alt = f.name;
    wrap.appendChild(img);
    body.appendChild(wrap);

    function mkBtn(label, title, fn) {
      var b = document.createElement('button');
      b.className = 'pv-btn'; b.textContent = label; b.title = title || label;
      b.addEventListener('click', fn); bar.appendChild(b); return b;
    }
    var info = null;

    function applyScale() {
      if (!natW || !natH) return;
      if (fitMode) {
        var bw = body.clientWidth - 48, bh = body.clientHeight - 48;
        if (bw > 0 && bh > 0) scale = Math.min(1, bw / natW, bh / natH) || 1;
      }
      img.style.width = Math.max(1, Math.round(natW * scale)) + 'px';
      img.style.height = 'auto';
      if (info) info.textContent = f.name + ' · ' + natW + '×' + natH + ' · ' + Math.round(scale * 100) + '% · ' + fmtSize(f.size);
    }

    mkBtn('适应窗口', '缩放至完整显示图片', function () { fitMode = true; applyScale(); });
    mkBtn('100%', '实际像素大小', function () { fitMode = false; scale = 1; applyScale(); });
    mkBtn('＋', '放大', function () { fitMode = false; scale = Math.min(16, scale * 1.25); applyScale(); });
    mkBtn('－', '缩小', function () { fitMode = false; scale = Math.max(0.05, scale / 1.25); applyScale(); });
    info = document.createElement('span');
    info.className = 'pv-info';
    info.textContent = f.name + ' · ' + fmtSize(f.size);
    bar.appendChild(info);

    img.onload = function () {
      natW = img.naturalWidth || 0;
      natH = img.naturalHeight || 0;
      fitMode = true;
      applyScale();
    };
    img.onerror = function () {
      wrap.innerHTML = '<div class="pv-msg"><b>无法显示这张图片</b>文件可能已损坏或格式不受支持</div>';
      info.textContent = f.name + ' · ' + fmtSize(f.size);
    };
    img.src = f.dataUrl;
    window.addEventListener('resize', function () { if (v.isOpen() && fitMode) applyScale(); });
  }

  api.toolbar.addButton({
    id: 'open-image',
    title: '图片查看器：打开本地图片',
    icon: ICON,
    onClick: open,
  });
})();
