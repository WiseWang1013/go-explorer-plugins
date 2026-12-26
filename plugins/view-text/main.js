/**
 * 文本 / 代码查看器：行号、自动换行、字号、复制
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  var EXTS = ['txt', 'log', 'ini', 'conf', 'cfg', 'xml', 'csv', 'tsv', 'yaml', 'yml', 'toml',
    'js', 'mjs', 'ts', 'tsx', 'jsx', 'css', 'py', 'java', 'c', 'h', 'cpp', 'hpp', 'cs',
    'go', 'rs', 'php', 'rb', 'sh', 'bat', 'cmd', 'ps1', 'sql'];

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择文本或代码文件',
      label: '文本 / 代码',
      extensions: EXTS,
      maxBytes: 16 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var text = typeof f.text === 'string' ? f.text : '';
    var lines = text.split(/\r\n|\r|\n/);
    var wrap = true, showLn = true, fontSize = 13;

    var v = api.viewer.open({
      title: '文本查看器',
      subtitle: f.name + ' · ' + fmtSize(f.size),
      icon: ICON,
    });
    if (!v) return;

    var bar = document.createElement('div'); bar.className = 'pv-bar';
    var body = document.createElement('div'); body.className = 'pv-body';
    v.root.appendChild(bar); v.root.appendChild(body);

    var pre = document.createElement('pre');
    pre.className = 'pv-pre';
    pre.style.padding = '0';
    pre.innerHTML = lines.map(function (ln, i) {
      return '<div class="pv-line"><span class="pv-ln">' + (i + 1) + '</span><span class="pv-txt">' + esc(ln === '' ? ' ' : ln) + '</span></div>';
    }).join('');
    body.appendChild(pre);

    function mkBtn(label, title, fn) {
      var b = document.createElement('button');
      b.className = 'pv-btn'; b.textContent = label; b.title = title || label;
      b.addEventListener('click', fn); bar.appendChild(b); return b;
    }
    var bWrap = mkBtn('自动换行', '切换自动换行 / 横向滚动', function () {
      wrap = !wrap;
      pre.classList.toggle('nowrap', !wrap);
      bWrap.classList.toggle('on', wrap);
      bWrap.textContent = wrap ? '自动换行：开' : '自动换行：关';
    });
    bWrap.classList.add('on');
    bWrap.textContent = '自动换行：开';
    var bLn = mkBtn('行号', '显示 / 隐藏行号', function () {
      showLn = !showLn;
      pre.classList.toggle('no-ln', !showLn);
      bLn.classList.toggle('on', showLn);
    });
    bLn.classList.add('on');
    function setFont(d) {
      fontSize = Math.max(10, Math.min(28, fontSize + d));
      pre.style.fontSize = fontSize + 'px';
    }
    mkBtn('A-', '减小字号', function () { setFont(-1); });
    mkBtn('A+', '增大字号', function () { setFont(1); });
    mkBtn('复制', '复制全部文本', async function () {
      await api.clipboard.write(text);
      api.notify('已复制文本内容');
    });
    var info = document.createElement('span');
    info.className = 'pv-info';
    info.textContent = f.name + ' · ' + lines.length + ' 行 · ' + fmtSize(f.size);
    bar.appendChild(info);
  }

  api.toolbar.addButton({
    id: 'open-text',
    title: '文本 / 代码查看器：打开本地文本文件',
    icon: ICON,
    onClick: open,
  });
})();
