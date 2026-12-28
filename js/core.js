// 公共工具：图标、转义、请求、提示等（前台与后台共用）

export const FONT_SLOTS = [
  { key: 'display', label: '标题 / Display' },
  { key: 'body', label: '正文 / Body' },
  { key: 'mono', label: '等宽小字 / Mono' }
];

export const FONT_PRESET_OPTIONS = [
  { value: 'jp-serif', label: '日本語 明朝 / 宋体（衬线）' },
  { value: 'jp-sans', label: '日本語 ゴシック / 黑体（无衬线）' },
  { value: 'cjk-serif', label: '中文宋体（CJK 衬线）' },
  { value: 'cjk-sans', label: '中文黑体（CJK 无衬线）' },
  { value: 'mono', label: '等宽 / 打字机' }
];

const DEFAULT_FONT_STACKS = {
  display: '"Fraunces", "Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif',
  body: '"Space Grotesk", "Noto Sans JP", "Yu Gothic", "YuGothic", "Hiragino Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
  mono: '"Space Mono", "Cascadia Code", Consolas, "MS Gothic", "Noto Sans JP", monospace'
};

const FONT_PRESET_STACKS = {
  'jp-serif': '"Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", "MS PMincho", serif',
  'jp-sans': '"Noto Sans JP", "Yu Gothic", "YuGothic", "Hiragino Sans", "Meiryo", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
  'cjk-serif': '"Noto Serif SC", "Songti SC", "STSong", "SimSun", "Noto Serif JP", "Yu Mincho", serif',
  'cjk-sans': '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "Yu Gothic", "Noto Sans JP", sans-serif',
  mono: '"Space Mono", "Cascadia Code", Consolas, "MS Gothic", monospace'
};

export function fontFamilyStack(choice, slot = 'body', fonts = []) {
  const key = String(choice || 'default');
  const fallback = DEFAULT_FONT_STACKS[slot] || DEFAULT_FONT_STACKS.body;
  if (key === 'default') return fallback;
  if (FONT_PRESET_STACKS[key]) return FONT_PRESET_STACKS[key];
  if (key.startsWith('font:')) {
    const id = key.slice(5);
    const found = (Array.isArray(fonts) ? fonts : []).find((f) => f && f.id === id);
    if (found) return `${JSON.stringify(found.family || `FB-${id}`)}, ${fallback}`;
  }
  return fallback;
}

const FONT_FORMATS = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };

export function installFontFaces(fonts = []) {
  if (typeof document === 'undefined') return;
  let style = document.getElementById('siteFontFaces');
  if (!style) {
    style = document.createElement('style');
    style.id = 'siteFontFaces';
    document.head.appendChild(style);
  }
  const list = Array.isArray(fonts) ? fonts : [];
  style.textContent = list
    .filter((f) => f && f.id && f.url)
    .map((f) => {
      const family = f.family || `FB-${f.id}`;
      const format = FONT_FORMATS[f.ext] || 'woff2';
      return `@font-face{font-family:${JSON.stringify(family)};src:url(${JSON.stringify(f.url)}) format(${JSON.stringify(format)});font-style:normal;font-weight:100 900;font-display:swap;}`;
    })
    .join('\n');
}

export function applySiteFonts(site, fonts = []) {
  installFontFaces(fonts);
  if (typeof document === 'undefined') return;
  let style = document.getElementById('siteFontVars');
  if (!style) {
    style = document.createElement('style');
    style.id = 'siteFontVars';
    document.head.appendChild(style);
  }
  const fontsCfg = site && site.fonts ? site.fonts : {};
  const display = fontFamilyStack(fontsCfg.display, 'display', fonts);
  const body = fontFamilyStack(fontsCfg.body, 'body', fonts);
  const mono = fontFamilyStack(fontsCfg.mono, 'mono', fonts);
  style.textContent = `#app.lp-app{--lp-display:${display};--lp-body:${body};--lp-mono:${mono};}`;
}

const ICON_PATHS = {
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 4v16M16 4v16M3 9h5M3 15h5M16 9h5M16 15h5"/><path d="M11 9.2l3.6 2.8-3.6 2.8z" fill="currentColor" stroke="none"/>',
  'arrow-up-right': '<path d="M7 17L17 7M8 7h9v9"/>',
  'arrow-right': '<path d="M4 12h16M14 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  'arrow-down': '<path d="M12 4v16M6 14l6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3zM13.5 6.5l3 3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 17l5-5 4 4 3-2 4 4"/>',
  logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  'file-text': '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11"/>',
  star: '<path d="M12 3.5l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17.4l-5.4 2.9 1.1-6.1L3.2 9.9l6.1-.8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  'chevron-left': '<path d="M15 5l-7 7 7 7"/>',
  'chevron-right': '<path d="M9 5l7 7-7 7"/>',
  'chevron-down': '<path d="M5 9l7 7 7-7"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9zM5 14l.8 1.8L7.5 16.5l-1.7.7L5 19l-.8-1.8L2.5 16.5l1.7-.7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 3.5L21.5 20h-19zM12 9.5v4.5M12 17h.01"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  heart: '<path d="M12 20s-7-4.3-7-9.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7 3.1c0 5-7 9.3-7 9.3z"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.6-2.6a4.5 4.5 0 0 0-6.4-6.4L11 6.6M14 10a4.5 4.5 0 0 0-6.4 0L5 12.6a4.5 4.5 0 0 0 6.4 6.4L13 17.4"/>',
  'zoom-in': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6M11 8v6"/>',
  eye_off: '<path d="M4 4l16 16M10.6 5.8A10.7 10.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.4 3.3M6.3 7.6A16.6 16.6 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.4 0 2.6-.3 3.8-.8"/>',
  eye_on: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'
  ,tag: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>'
  ,'chevron-up': '<path d="M5 15l7-7 7 7"/>'
  ,sliders: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>'
  ,type: '<path d="M5 7V4h14v3M12 4v16M8 20h8"/>'
};

export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function $sel(selector, root = document) {
  return root.querySelector(selector);
}
export function $all(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

export async function api(path, options = {}) {
  const init = {
    method: options.method || 'GET',
    headers: { Accept: 'application/json' },
    credentials: 'same-origin'
  };
  if (options.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    const err = new Error('网络连接失败，请确认服务正在运行');
    err.status = 0;
    throw err;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore non-json */
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || `请求失败（${res.status}）`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function uploadFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('没有选择文件'));
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/upload');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'upload'));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === 'function') onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error((data && data.error) || `上传失败（${xhr.status}）`));
    };
    xhr.onerror = () => reject(new Error('网络错误，上传失败'));
    xhr.send(file);
  });
}

export function uploadFontFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('没有选择字体文件'));
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/upload-font');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'font'));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === 'function') onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error((data && data.error) || `上传失败（${xhr.status}）`));
    };
    xhr.onerror = () => reject(new Error('网络错误，上传失败'));
    xhr.send(file);
  });
}

export function fmtBytes(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function parseDate(iso) {
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d : new Date();
}

const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function dateParts(iso) {
  const d = parseDate(iso);
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: MONTHS_EN[d.getMonth()],
    monthNum: d.getMonth() + 1,
    year: d.getFullYear()
  };
}

export function fmtDate(iso) {
  const d = parseDate(iso);
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export function fmtDateTime(iso) {
  const d = parseDate(iso);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function dateInputValue(iso) {
  const d = parseDate(iso);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function debounce(fn, wait = 220) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

const CUSTOM_PAPER_VARS = [
  '--paper', '--paper-deep', '--paper-2', '--paper-light', '--ink', '--ink-soft',
  '--muted', '--line', '--line-soft', '--accent', '--accent-ink'
];
function paperMix(a, b, weight) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const channels = pa.map((v, i) => Math.round(v * (1 - weight) + pb[i] * weight));
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function applyPaperTone(tone, customColor) {
  const allowed = ['cream', 'white', 'grey', 'ivory', 'blush', 'sage', 'mist', 'sand', 'custom'];
  const value = allowed.includes(tone) ? tone : 'cream';
  const root = document.documentElement;
  root.dataset.paper = value;
  for (const prop of CUSTOM_PAPER_VARS) root.style.removeProperty(prop);
  if (value !== 'custom') return;

  const hex = /^#[0-9a-fA-F]{6}$/.test(String(customColor || '')) ? String(customColor).toLowerCase() : '#f2ede1';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const dark = luminance < 0.42;
  const ink = dark ? '#f6f1e6' : '#15130f';
  const vars = {
    '--paper': hex,
    '--paper-deep': dark ? paperMix(hex, '#000000', 0.24) : paperMix(hex, '#000000', 0.1),
    '--paper-2': dark ? paperMix(hex, '#ffffff', 0.07) : paperMix(hex, '#000000', 0.04),
    '--paper-light': dark ? paperMix(hex, '#ffffff', 0.14) : paperMix(hex, '#ffffff', 0.52),
    '--ink': ink,
    '--ink-soft': dark ? '#d8d1c4' : '#39342b',
    '--muted': dark ? '#b2aa9c' : '#7d7566',
    '--line': ink,
    '--line-soft': dark ? 'rgba(246, 241, 230, 0.22)' : 'rgba(21, 19, 15, 0.18)',
    '--accent': dark ? 'rgba(246, 241, 230, 0.12)' : 'rgba(21, 19, 15, 0.07)',
    '--accent-ink': ink
  };
  for (const [prop, val] of Object.entries(vars)) root.style.setProperty(prop, val);
}

export function toast(message, type = 'ok', duration = 2800) {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'toast-root';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, duration);
}

export function confirmDialog({ title = '确认操作', message = '', confirmText = '确定', cancelText = '取消', danger = false } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-layer confirm-layer';
    wrap.innerHTML = `
      <div class="modal-backdrop" data-act="cancel"></div>
      <div class="confirm-box" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="confirm-icon ${danger ? 'danger' : ''}">${icon(danger ? 'trash' : 'info')}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(message)}</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-plain" data-act="cancel">${esc(cancelText)}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-ink'}" data-act="ok">${esc(confirmText)}</button>
        </div>
      </div>`;
    const close = (value) => {
      document.removeEventListener('keydown', onKey);
      wrap.remove();
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    wrap.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'ok') close(true);
      else if (act === 'cancel') close(false);
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('[data-act="ok"]')?.focus();
  });
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function externalAttrs(url) {
  return /^https?:\/\//i.test(url || '') ? 'target="_blank" rel="noopener noreferrer"' : '';
}
