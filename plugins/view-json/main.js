/**
 * JSON 查看器：格式化 / 单行切换、语法高亮、复制、解析错误提示
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H6a2 2 0 00-2 2v3a2 2 0 01-2 2 2 2 0 012 2v3a2 2 0 002 2h2M16 4h2a2 2 0 012 2v3a2 2 0 002 2 2 2 0 00-2 2v3a2 2 0 01-2 2h-2"/></svg>';

  function escKeepQuote(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlight(json) {
    return escKeepQuote(json).replace(/("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (m) {
      var cls = 'pv-tk-num';
      if (/^"/.test(m)) {
        cls = /:\s*$/.test(m) ? 'pv-tk-key' : 'pv-tk-str';
      } else if (m === 'true' || m === 'false') {
        cls = 'pv-tk-lit';
      } else if (m === 'null') {
        cls = 'pv-tk-null';
      }
      return '<span class="' + cls + '">' + m + '</span>';
    });
  }

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择 JSON 文件',
      label: 'JSON 文件',
      extensions: ['json'],
      maxBytes: 24 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var raw = typeof f.text === 'string' ? f.text : '';
    var parsed, parseErr = '';
    try { parsed = JSON.parse(raw); } catch (e) { parseErr = String((e && e.message) || e); }
    var pretty = parseErr ? raw : JSON.stringify(parsed, null, 2);
    var compact = parseErr ? raw : JSON.stringify(parsed);
    if (!parseErr && pretty === undefined) { pretty = raw; compact = raw; }

    var mode = 'pretty';
    var v = api.viewer.open({
      title: 'JSON 查看器',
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
    function render() {
      body.innerHTML = '';
      if (parseErr) {
        var msg = document.createElement('div');
        msg.className = 'pv-msg';
        msg.innerHTML = '<b>JSON 解析失败</b>' + escKeepQuote(parseErr);
        body.appendChild(msg);
        var rawPre = document.createElement('pre');
        rawPre.className = 'pv-pre';
        rawPre.textContent = raw;
        body.appendChild(rawPre);
        return;
      }
      var pre = document.createElement('pre');
      pre.className = 'pv-pre' + (mode === 'compact' ? ' nowrap' : '');
      pre.innerHTML = highlight(mode === 'pretty' ? pretty : compact);
      body.appendChild(pre);
    }
    var bPretty = mkBtn('格式化', '以缩进格式显示', function () {
      if (parseErr) return;
      mode = 'pretty';
      bPretty.classList.add('on'); bCompact.classList.remove('on');
      render();
    });
    var bCompact = mkBtn('单行', '压缩为单行显示（不换行，可横向滚动）', function () {
      if (parseErr) return;
      mode = 'compact';
      bPretty.classList.remove('on'); bCompact.classList.add('on');
      render();
    });
    if (parseErr) { bPretty.disabled = true; bCompact.disabled = true; } else { bPretty.classList.add('on'); }
    mkBtn('复制', '复制当前显示的内容', async function () {
      await api.clipboard.write(parseErr ? raw : (mode === 'pretty' ? pretty : compact));
      api.notify('已复制 JSON 内容');
    });
    var info = document.createElement('span');
    info.className = 'pv-info';
    info.textContent = f.name + ' · ' + fmtSize(f.size) + (parseErr ? ' · 解析失败' : ' · ' + (mode === 'pretty' ? pretty : compact).split('\n').length + ' 行');
    bar.appendChild(info);
    render();
  }

  api.toolbar.addButton({
    id: 'open-json',
    title: 'JSON 查看器：打开本地 JSON 文件',
    icon: ICON,
    onClick: open,
  });
})();
