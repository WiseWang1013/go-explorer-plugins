/**
 * Markdown 阅读器：内置轻量 Markdown 渲染（标题 / 列表 / 代码块 / 引用 / 表格 / 强调 / 链接），渲染与源码切换
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 15V9l3 3 3-3v6M16 9v6M14 13l2 2 2-2"/></svg>';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function inline(s) {
    var codes = [];
    s = s.replace(/`([^`\n]+)`/g, function (m, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, function (m, alt, url) {
      if (!/^(https?:\/\/|data:image\/)/i.test(url)) return m;
      return '<img alt="' + alt + '" src="' + url + '" style="max-width:100%">';
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, function (m, text, url) {
      if (!/^(https?:\/\/|mailto:|#)/i.test(url)) return text;
      return '<a href="' + url + '" target="_blank" rel="noreferrer">' + text + '</a>';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return '<code>' + codes[Number(i)] + '</code>'; });
    return s;
  }

  function renderMd(src) {
    var lines = String(src).replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var i = 0, inCode = false, codeBuf = [];
    var para = [], listType = '';
    function flushPara() { if (para.length) { out.push('<p>' + inline(para.join('<br>')) + '</p>'); para = []; } }
    function flushList() { if (listType) { out.push('</' + listType + '>'); listType = ''; } }
    function closeAll() { flushPara(); flushList(); }
    function splitRow(r) {
      return r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
    }
    var m;
    while (i < lines.length) {
      var line = lines[i];
      if (inCode) {
        if (/^```/.test(line)) { out.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>'); inCode = false; codeBuf = []; }
        else codeBuf.push(line);
        i++; continue;
      }
      if (/^```/.test(line)) { closeAll(); inCode = true; codeBuf = []; i++; continue; }
      if (/^\s*$/.test(line)) { closeAll(); i++; continue; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) {
        closeAll();
        var lv = m[1].length;
        out.push('<h' + lv + '>' + inline(m[2].replace(/\s+#+\s*$/, '')) + '</h' + lv + '>');
        i++; continue;
      }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { closeAll(); out.push('<hr>'); i++; continue; }
      if (/^\s*>\s?/.test(line)) {
        closeAll();
        var q = [];
        while (i < lines.length && /^\s*>\s?(.*)$/.test(lines[i])) { q.push(/^\s*>\s?(.*)$/.exec(lines[i])[1]); i++; }
        out.push('<blockquote>' + renderMd(q.join('\n')) + '</blockquote>');
        continue;
      }
      if ((m = /^\s*[-*+]\s+(.*)$/.exec(line))) {
        flushPara();
        if (listType !== 'ul') { flushList(); out.push('<ul>'); listType = 'ul'; }
        out.push('<li>' + inline(m[1]) + '</li>'); i++; continue;
      }
      if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) {
        flushPara();
        if (listType !== 'ol') { flushList(); out.push('<ol>'); listType = 'ol'; }
        out.push('<li>' + inline(m[1]) + '</li>'); i++; continue;
      }
      if (line.indexOf('|') >= 0 && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        closeAll();
        var head = splitRow(line);
        var rows = [];
        i += 2;
        while (i < lines.length && lines[i].indexOf('|') >= 0 && !/^\s*$/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        out.push('<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + rows.map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table>');
        continue;
      }
      flushList();
      para.push(line);
      i++;
    }
    if (inCode) out.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>');
    closeAll();
    return out.join('\n');
  }

  function docHtml(bodyHtml, dark) {
    var bg = dark ? '#202124' : '#ffffff';
    var fg = dark ? '#e8eaed' : '#202124';
    var codeBg = dark ? '#2d2e31' : '#f1f3f4';
    var bd = dark ? '#5f6368' : '#dadce0';
    var ac = dark ? '#8ab4f8' : '#1a73e8';
    var css = 'html{background:' + bg + '}body{margin:0;padding:26px 36px 48px;background:' + bg + ';color:' + fg +
      ';font:15px/1.75 "Segoe UI","Microsoft YaHei",Arial,sans-serif;word-wrap:break-word}'
      + 'h1,h2,h3,h4,h5,h6{line-height:1.35;margin:1.25em 0 .55em}'
      + 'h1{font-size:1.7em;border-bottom:1px solid ' + bd + ';padding-bottom:.3em}'
      + 'h2{font-size:1.4em;border-bottom:1px solid ' + bd + ';padding-bottom:.25em}'
      + 'p{margin:.6em 0}a{color:' + ac + '}'
      + 'code{font:87% Consolas,"Cascadia Mono",monospace;background:' + codeBg + ';padding:1px 5px;border-radius:4px}'
      + 'pre{background:' + codeBg + ';padding:12px 14px;border-radius:8px;overflow:auto}'
      + 'pre code{background:transparent;padding:0;font-size:13px;line-height:1.6}'
      + 'blockquote{margin:.8em 0;padding:.1em 14px;border-left:3px solid ' + ac + ';opacity:.88}'
      + 'table{border-collapse:collapse;margin:.8em 0}th,td{border:1px solid ' + bd + ';padding:5px 10px;text-align:left}'
      + 'hr{border:0;border-top:1px solid ' + bd + ';margin:1.4em 0}img{max-width:100%}ul,ol{padding-left:1.6em}';
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + css + '</style></head><body>' + bodyHtml + '</body></html>';
  }

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择 Markdown 文件',
      label: 'Markdown 文档',
      extensions: ['md', 'markdown'],
      maxBytes: 8 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var src = typeof f.text === 'string' ? f.text : '';
    var dark = document.body.classList.contains('theme-dark');
    var rendered = docHtml(renderMd(src), dark);
    var mode = 'render';

    var v = api.viewer.open({
      title: 'Markdown 阅读器',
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
    var bRender = mkBtn('渲染', '渲染后的阅读视图');
    var bSource = mkBtn('源码', '查看 Markdown 源码');
    mkBtn('复制源码', '复制 Markdown 源码', async function () {
      await api.clipboard.write(src);
      api.notify('已复制 Markdown 源码');
    });
    var info = document.createElement('span');
    info.className = 'pv-info';
    info.textContent = f.name + ' · ' + fmtSize(f.size) + ' · ' + src.split(/\r\n|\r|\n/).length + ' 行';
    bar.appendChild(info);

    function setMode(m) {
      mode = m;
      bRender.classList.toggle('on', m === 'render');
      bSource.classList.toggle('on', m === 'source');
      body.innerHTML = '';
      if (m === 'render') {
        var frame = document.createElement('iframe');
        frame.className = 'pv-pane';
        frame.setAttribute('title', f.name);
        frame.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox');
        frame.srcdoc = rendered;
        body.appendChild(frame);
      } else {
        var pre = document.createElement('pre');
        pre.className = 'pv-pre';
        pre.textContent = src;
        body.appendChild(pre);
      }
    }
    bRender.addEventListener('click', function () { setMode('render'); });
    bSource.addEventListener('click', function () { setMode('source'); });
    setMode('render');
  }

  api.toolbar.addButton({
    id: 'open-markdown',
    title: 'Markdown 阅读器：打开本地 Markdown 文件',
    icon: ICON,
    onClick: open,
  });
})();
