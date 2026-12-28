// 首屏 / 文章加载动画：由后台「布局 → 网页加载动画」控制。
// 这个模块同时被浏览器与服务端引用，所以保持纯函数、无 DOM 依赖。

export const LOADING_STYLES = [
  { value: 'chiyu', label: '痴语字标（墨点）' },
  { value: 'frames', label: '逐帧计数' },
  { value: 'reel', label: '旋转胶片' },
  { value: 'ink', label: '墨点扩散' },
  { value: 'bar', label: '墨线进度' },
  { value: 'custom', label: '自定义图片 / GIF' }
];

const STYLE_VALUES = new Set(LOADING_STYLES.map((s) => s.value));

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function parseLoadingStyle(value) {
  const style = String(value || '');
  return STYLE_VALUES.has(style) ? style : 'chiyu';
}

export function loadingGraphicHTML(style, image) {
  switch (style) {
    case 'frames':
      return '<i>01</i><i>02</i><i>03</i><i>04</i>';
    case 'reel':
      return '<span class="lg-reel"></span>';
    case 'ink':
      return '<i></i><i></i><i></i>';
    case 'bar':
      return '<i></i>';
    case 'custom':
      return image
        ? `<img src="${escapeHtml(image)}" alt="">`
        : '<span class="lg-dot"></span><span class="lg-dot"></span><span class="lg-dot"></span>';
    case 'chiyu':
    default:
      return '<span class="lg-dot"></span><span class="lg-dot"></span><span class="lg-dot"></span>';
  }
}

export function bootScreenHTML(loading = {}) {
  const style = parseLoadingStyle(loading.style);
  const text = String(loading.text ?? '痴语。').trim();
  return `<div class="boot-screen boot-style-${style} load-style-${style}" data-boot-style="${style}">
    <div class="boot-graphic" aria-hidden="true">${loadingGraphicHTML(style, loading.image || '')}</div>
    ${text ? `<div class="boot-text">${escapeHtml(text)}</div>` : ''}
  </div>`;
}

export function loadingViewHTML(loading = {}, label = '') {
  const style = parseLoadingStyle(loading.style);
  const text = String(loading.text ?? '').trim();
  return `<div class="lp-loading lp-loading-${style} load-style-${style}">
    <div class="lp-loading-graphic" aria-hidden="true">${loadingGraphicHTML(style, loading.image || '')}</div>
    ${text ? `<div class="lp-loading-brand">${escapeHtml(text)}</div>` : ''}
    ${label ? `<span>${escapeHtml(label)}</span>` : ''}
  </div>`;
}
