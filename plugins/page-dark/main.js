/**
 * 示例插件：网页深色模式
 * 通过 api.styles.setPageCSS 向网页注入样式；通过 api.settings 读取/监听设置。
 */
var darkOn = false;

function buildCss(settings) {
  var intensity = Math.max(0.6, Math.min(1, Number(settings.intensity) || 0.9));
  var css = 'html{filter:invert(' + intensity + ') hue-rotate(180deg) !important;background:#111 !important;}';
  if (settings.protectMedia !== false) {
    css += 'img,video,picture,canvas,svg,iframe{filter:invert(' + intensity + ') hue-rotate(180deg) !important;}';
    css += 'img[src$=".svg"],svg{filter:invert(' + intensity + ') hue-rotate(180deg) !important;}';
  }
  return css;
}

async function apply() {
  if (darkOn) {
    var settings = await api.settings.get();
    api.styles.setPageCSS(buildCss(settings));
  } else {
    api.styles.setPageCSS('');
  }
  btn.setActive(darkOn);
  btn.setTitle(darkOn ? '网页深色模式：已开启（点击关闭）' : '网页深色模式：已关闭（点击开启）');
}

async function toggle() {
  darkOn = !darkOn;
  await apply();
  api.notify(darkOn ? '已开启网页深色模式' : '已关闭网页深色模式');
}

var btn = api.toolbar.addButton({
  id: 'dark-toggle',
  title: '网页深色模式：已关闭（点击开启）',
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>',
  onClick: toggle,
});

api.settings.onChange(function () {
  if (darkOn) apply();
});
