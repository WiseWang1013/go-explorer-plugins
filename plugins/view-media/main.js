/**
 * 音视频播放器：本地音频 / 视频文件播放，支持循环播放与时长显示
 */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/></svg>';
  var VIDEO_EXTS = ['mp4', 'webm', 'mov', 'mkv', 'ogv'];

  function fmtSize(n) {
    if (!n || n < 0) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (i ? v.toFixed(1) : v) + ' ' + u[i];
  }
  function fmtDur(sec) {
    if (!isFinite(sec) || sec < 0) return '';
    sec = Math.floor(sec);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  async function open() {
    var f = await api.viewer.pickFile({
      title: '选择音频或视频文件',
      label: '音视频文件',
      extensions: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac', 'mp4', 'webm', 'mov', 'mkv', 'ogv'],
      maxBytes: 96 * 1024 * 1024,
    });
    if (!f || f.canceled) return;
    if (!f.ok) { api.notify(f.error || '无法读取文件'); return; }

    var isVideo = VIDEO_EXTS.indexOf(String(f.ext || '').toLowerCase()) >= 0;
    var blobUrl = '';
    var media = null;

    var v = api.viewer.open({
      title: isVideo ? '视频播放器' : '音频播放器',
      subtitle: f.name + ' · ' + fmtSize(f.size),
      icon: ICON,
      onClose: function () {
        try { if (media) { media.pause(); media.removeAttribute('src'); media.load(); } } catch (e) {}
        if (blobUrl) { try { URL.revokeObjectURL(blobUrl); } catch (e) {} blobUrl = ''; }
      },
    });
    if (!v) return;

    var bar = document.createElement('div'); bar.className = 'pv-bar';
    var body = document.createElement('div'); body.className = 'pv-body center';
    v.root.appendChild(bar); v.root.appendChild(body);

    var info = document.createElement('span');
    info.className = 'pv-info';
    info.textContent = f.name + ' · ' + fmtSize(f.size);
    bar.appendChild(info);

    var bLoop = document.createElement('button');
    bLoop.className = 'pv-btn';
    bLoop.textContent = '循环播放：关';
    bLoop.title = '切换循环播放';
    bLoop.addEventListener('click', function () {
      var on = !(media && media.loop);
      if (media) media.loop = on;
      bLoop.textContent = on ? '循环播放：开' : '循环播放：关';
      bLoop.classList.toggle('on', on);
    });
    bar.insertBefore(bLoop, info);

    var loading = document.createElement('div');
    loading.className = 'pv-msg';
    loading.textContent = '正在载入媒体…';
    body.appendChild(loading);

    try {
      var res = await fetch(f.dataUrl);
      var blob = await res.blob();
      blobUrl = URL.createObjectURL(blob);
      body.innerHTML = '';
      media = document.createElement(isVideo ? 'video' : 'audio');
      media.controls = true;
      media.preload = 'metadata';
      media.src = blobUrl;
      if (isVideo) {
        media.style.cssText = 'max-width:92%;max-height:calc(100vh - 220px);border-radius:8px;background:#000;outline:none;box-shadow:0 2px 16px rgba(0,0,0,.2);';
      } else {
        media.style.cssText = 'width:min(560px,92%);outline:none;';
      }
      media.addEventListener('loadedmetadata', function () {
        var dur = fmtDur(media.duration);
        info.textContent = f.name + ' · ' + fmtSize(f.size) + (dur ? ' · ' + dur : '')
          + (isVideo && media.videoWidth ? ' · ' + media.videoWidth + '×' + media.videoHeight : '');
      });
      media.addEventListener('error', function () {
        body.innerHTML = '<div class="pv-msg"><b>无法播放这个文件</b>编码格式可能不受当前内核支持</div>';
      });
      body.appendChild(media);
    } catch (e) {
      loading.innerHTML = '<b>无法载入媒体</b>' + String((e && e.message) || e);
    }
  }

  api.toolbar.addButton({
    id: 'open-media',
    title: '音视频播放器：打开本地音频 / 视频文件',
    icon: ICON,
    onClick: open,
  });
})();
