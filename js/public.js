// Layout Book —— 公开站点（黑白手作 × Layout 用纸 / 镜号 / 定位孔 / 律表）

import {
  icon, esc, api, fmtDate, dateParts, pad2, debounce, applyPaperTone, toast,
  copyText, externalAttrs, $all, applySiteFonts, fontFamilyStack
} from './core.js';
import { loadingViewHTML } from './loading.js';
import { staticSearch } from './search-static.js';

const state = { site: null, posts: [], gallery: [], fonts: [] };
let appEl = null;
let viewEl = null;
let revealObserver = null;
let cleanups = [];
let routeSeq = 0;
let activeLightbox = null;
let searchLayer = null;
let searchTimer = null;
let searchToken = 0;
let currentWorks = [];

const NAV_LINKS = [
  { href: '/', key: 'navHome', num: '01' },
  { href: '/works', key: 'navWorks', num: '02' },
  { href: '/journal', key: 'navJournal', num: '03' },
  { href: '/about', key: 'navAbout', num: '04' }
];

const layout = () => state.site.layout || {};
const isBw = () => layout().contentTone === 'bw';
const toneClass = () => (isBw() ? ' tone-bw' : '');
const siteName = () => state.site.siteName || '痴语。';

const STRINGS = {
  navHome: ['Home', 'ホーム', '首页'],
  navWorks: ['Works', '作品', '作品'],
  navJournal: ['Blog', '作画メモ', '手记'],
  navAbout: ['About', 'プロフィール', '关于'],
  search: ['Search', '検索', '搜索'],
  menuOpen: ['Open menu', 'メニューを開く', '打开菜单'],
  menuClose: ['Close menu', 'メニューを閉じる', '关闭菜单'],
  viewWorks: ['View Works', '作品を見る', '看作品'],
  readJournal: ['Read Blog', '作画メモを読む', '读创作手记'],
  viewAll: ['View all', 'すべて見る', '全部作品'],
  readAll: ['All notes', 'すべてのノート', '全部手记'],
  moreAbout: ['More about me', 'もっと知る', '认识我更多'],
  statWorks: ['Works', '作品', '件作品'],
  statNotes: ['Notes', 'ノート', '篇手记'],
  footerExplore: ['Explore', 'エクスプローラ', '逛逛'],
  footerElsewhere: ['Elsewhere', 'リンク', '找到我'],
  footerContact: ['Contact', 'お問い合わせ', '联系'],
  footerSearch: ['Search the site', 'サイト内を検索', '搜索站内内容'],
  footerCommission: ['Commissions & collaborations', 'お仕事のご相談', '合作与约稿'],
  footerAdmin: ['Admin', '管理画面', '管理后台'],
  pageWorks: ['Works', '作品', '作品画廊'],
  pageJournal: ['Blog', '作画メモ', '创作手记'],
  pageAbout: ['About', 'プロフィール', '关于'],
  kickerSelectedWorks: ['Selected Works', 'セレクトワークス', '精选作品'],
  kickerLatestNotes: ['Latest Notes', '最新ノート', '最近更新'],
  kickerProfile: ['Profile', 'プロフィール', '关于'],
  kickerIndex: ['Index', 'インデックス', '标签索引'],
  tagsTitle: ['Browse by Tag', 'タグから見る', '按标签翻一翻'],
  homeSearchTitle: ['Search', '検索', '站内搜索'],
  homeSearchLead: ['Search works, blog & tags…', '作品・作画メモ・タグを検索…', '搜索文章、作品与标签…'],
  countWorks: ['Works', '作品', '件作品'],
  countNotes: ['Notes', 'ノート', '篇手记'],
  worksCategories: ['Categories', 'カテゴリー', '栏目'],
  worksTags: ['Tags', 'タグ', '标签'],
  worksAll: ['All', 'すべて', '全部'],
  worksSearchPlaceholder: ['Search title, description or tag…', 'タイトル・説明・タグを検索…', '搜索标题、描述或标签…'],
  worksEmptyTitle: ['No works here yet', 'まだ作品がありません', '这个栏目下还没有作品'],
  worksEmptyText: ['Try another category, or add new work in the admin.', '別のカテゴリーを見るか、管理画面から作品を追加してください。', '换一个分类看看，或者去后台添加新作品。'],
  worksSearchEmptyTitle: ['No matching works', '該当する作品がありません', '没有找到相关作品'],
  worksSearchEmptyText: ['Try another keyword or clear the filters.', '別のキーワードを試すか、絞り込みを解除してください。', '换个关键词，或者清空筛选。'],
  categoryOther: ['Other', 'その他', '其他'],
  categoryAllLabel: ['Category', 'カテゴリー', '栏目'],
  categoryTagLabel: ['Tag', 'タグ', '标签'],
  groupNotes: ['Notes', 'ノート', '文章'],
  groupPlates: ['Works', '作品', '作品'],
  clearFilters: ['Clear filters', '絞り込みを解除', '清空筛选'],
  journalSearchPlaceholder: ['Search title, body or tags…', 'タイトル・本文・タグを検索…', '搜索标题、正文或标签…'],
  noPostsTitle: ['No matching notes', '該当するノートがありません', '没有找到相关手记'],
  noPostsText: ['Try another keyword, or browse all blog notes.', '別のキーワードを試すか、すべての作画メモを見てください。', '换个关键词，或者看看全部手记。'],
  minRead: ['min read', '分で読めます', '分钟阅读'],
  articleBack: ['Blog', '作画メモ', '创作手记'],
  articleNote: ['Note', 'ノート', '手记'],
  articleCover: ['Cover', 'カバー', '封面'],
  articleTags: ['Tags', 'タグ', '标签'],
  articleTagsHint: ['Click a tag to read more on this theme', 'タグをクリックすると同じテーマの記事を表示', '点击标签查看同主题手记'],
  copyLink: ['Copy link', 'リンクをコピー', '复制文章链接'],
  copied: ['Link copied', 'リンクをコピーしました', '文章链接已复制'],
  copyFailed: ['Copy failed — please copy the address bar link.', 'コピーに失敗しました。アドレスバーのリンクをコピーしてください。', '复制失败，请手动复制地址栏链接'],
  prevPost: ['Previous', '前の記事', '上一篇'],
  nextPost: ['Next', '次の記事', '下一篇'],
  backJournal: ['All blog notes', 'すべての作画メモ', '返回全部手记'],
  loadingArticle: ['Turning to this page…', 'ページを開いています…', '正在翻到手记这一页…'],
  articleErrorTitle: ["This article can't be opened right now", '現在この記事を開けません', '这篇文章暂时打不开'],
  retry: ['Retry', '再読み込み', '重试'],
  bootErrorTitle: ["The paper hasn't unfolded yet", '紙がまだ広がっていません', '画纸暂时没展开'],
  reload: ['Reload', '再読み込み', '重新加载'],
  skillsLabel: ['Skills / Tools', 'ツール', '技能与工具'],
  socialLabel: ['Elsewhere', 'リンク', '社交链接'],
  contactLabel: ['Contact', 'お問い合わせ', '联系'],
  contactTitle: ["Let's make something together.", '一緒に何か作りましょう。', '一起做点好玩的？'],
  contactText: ['Short films, music videos, character design and storyboards — drop me a line.', 'ショートフィルム、MV、キャラクターデザイン、絵コンテのご相談はお気軽に。', '短片、MV、角色设计或分镜合作，都欢迎来信。'],
  emailMe: ['Email me', 'メールする', '发邮件'],
  searchOverlayTitle: ['Search', '検索', '站内搜索'],
  closeEsc: ['ESC / Close', 'ESC / 閉じる', 'ESC / 关闭'],
  searchPlaceholder: ['Search works, blog, tags…', '作品・作画メモ・タグを検索…', '搜索文章、作品、标签…'],
  searchHint: ['Type to search · / or Ctrl+K to open · ESC to close', '入力して検索 ・ / または Ctrl+K で開く ・ ESC で閉じる', '输入关键词开始搜索 · / 或 Ctrl+K 快速打开 · ESC 关闭'],
  popularTags: ['Popular tags', 'よく使うタグ', '常出现的标签'],
  searchQuickJournal: ['All blog posts', 'すべての作画メモ', '全部手记'],
  searchQuickWorks: ['All works', 'すべての作品', '全部作品'],
  searchQuickAbout: ['About', 'プロフィール', '关于'],
  contentIndex: ['Content Index', 'コンテンツ索引', '内容索引'],
  searchFieldLabel: ['Search keywords', '検索キーワード', '搜索关键词'],
  searching: ['Searching…', '検索中…', '正在搜索…'],
  searchUnavailable: ['Search is temporarily unavailable', '検索を利用できません', '搜索暂时不可用'],
  noResultsFor: ['No results for', '該当なし', '没有找到'],
  noResultsHint: ['Try a different keyword, or browse the tags below.', '別のキーワードを試すか、タグから探してください。', '换一个关键词，或者看看下面的标签。'],
  mediaImage: ['Image', '画像', '图片'],
  mediaVideo: ['Video', '動画', '视频'],
  workNoCategory: ['Other', 'その他', '其他'],
  notFoundTitle: ["This frame hasn't been drawn yet.", 'このコマはまだ描かれていません。', '这一格，还没画。'],
  notFoundText: ['The page may have been trimmed, or moved to another timeline.', 'ページが削除されたか、別のタイムラインへ移動したようです。', '页面可能被剪掉了，或者它去了别的时间线。'],
  backHome: ['Back home', 'ホームに戻る', '回到首页'],
  browseJournal: ['Browse blog', '作画メモを見る', '翻翻手记'],
  allRightsReserved: ['All rights reserved', 'All rights reserved', '保留所有权利'],
  pageNotFound404: ['Page not found', 'ページが見つかりません', '页面未找到'],
  metaWorksDescription: ['Selected animations, drawings, comics and illustrations.', 'アニメーション、ドローイング、コミック、イラストレーションの作品。', '精选动画、速写、漫画与插画作品。'],
};

const PAGE_TITLE_KEYS = { works: 'pageWorks', journal: 'pageJournal', about: 'pageAbout' };
const PAGE_SITE_TITLE_KEYS = { works: 'galleryTitle', journal: 'blogTitle', about: 'aboutTitle' };
const locale = () => (['enja', 'en', 'ja', 'zh'].includes(state.site?.uiLocale) ? state.site.uiLocale : 'enja');
const tr = (key, vars = {}) => {
  const row = STRINGS[key] || [key, key, key];
  const l = locale();
  let text = l === 'ja' ? row[1] || row[0] : l === 'zh' ? row[2] || row[0] : row[0];
  for (const [name, value] of Object.entries(vars)) text = String(text).replace(new RegExp(`\\{${name}\\}`, 'g'), String(value));
  return text;
};
const pair = (key, vars = {}) => {
  const row = STRINGS[key] || [key, key, key];
  const l = locale();
  if (l === 'ja') return esc(tr(key, vars));
  if (l === 'zh') return esc(tr(key, vars));
  if (l === 'en') return esc(tr(key, vars));
  return `<span class="lp-en">${esc(tr(key, vars))}</span><span class="lp-ja">${esc((row[1] || row[0]).replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? `{${name}}`)))}</span>`;
};

function pageTitleHTML(kind) {
  if (locale() === 'zh') {
    return esc(state.site[PAGE_SITE_TITLE_KEYS[kind]] || tr(PAGE_TITLE_KEYS[kind]));
  }
  return `<span class="lp-title-pair">${pair(PAGE_TITLE_KEYS[kind])}</span>`;
}

function pageTitlePlain(kind) {
  if (locale() === 'zh') {
    return state.site[PAGE_SITE_TITLE_KEYS[kind]] || tr(PAGE_TITLE_KEYS[kind]);
  }
  return tr(PAGE_TITLE_KEYS[kind]);
}

function pageLocalTitle(kind) {
  if (locale() === 'zh') return '';
  return state.site[PAGE_SITE_TITLE_KEYS[kind]] || '';
}

function ensureBgLayer() {
  let layer = document.getElementById('lpPageBg');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'lpPageBg';
    layer.className = 'lp-page-bg';
    layer.setAttribute('aria-hidden', 'true');
    document.body.prepend(layer);
  }
  return layer;
}

function backgroundForPath(path) {
  const bgs = layout().backgrounds || {};
  const pageKey = path === '/works'
    ? 'works'
    : path === '/journal'
      ? 'journal'
      : path === '/about'
        ? 'about'
        : path.startsWith('/journal/')
          ? 'article'
          : path === '/'
            ? 'home'
            : '';
  return { url: (pageKey && bgs[pageKey]) || bgs.site || '', overlay: Number(bgs.overlay) || 0, tone: bgs.tone || 'original' };
}

function applyPageBackground(path) {
  const layer = ensureBgLayer();
  const bg = backgroundForPath(path);
  if (!bg.url) {
    layer.style.display = 'none';
    layer.style.backgroundImage = '';
    appEl.classList.remove('lp-has-bg');
    return;
  }
  layer.style.display = 'block';
  layer.style.backgroundImage = `url("${String(bg.url).replace(/"/g, '%22')}")`;
  layer.classList.toggle('is-bw', bg.tone === 'bw');
  layer.style.setProperty('--lp-bg-overlay', String(Math.max(0, Math.min(95, bg.overlay)) / 100));
  appEl.classList.add('lp-has-bg');
}

/* ==========================================================================
   启动与外壳
   ========================================================================== */

export async function initPublic(root) {
  appEl = root;
  appEl.className = 'lp-app';

  try {
    const [site, posts, gallery, fonts] = await Promise.all([
      api('/api/public/site.json'),
      api('/api/public/posts.json'),
      api('/api/public/gallery.json'),
      api('/api/public/fonts.json')
    ]);
    state.site = site;
    state.posts = Array.isArray(posts) ? posts : [];
    state.gallery = Array.isArray(gallery) ? gallery : [];
    state.fonts = Array.isArray(fonts) ? fonts : [];
  } catch (err) {
    appEl.innerHTML = `<div class="lp-container"><div class="lp-empty" style="margin-top:80px">
      <span class="lp-empty-title">${pair('bootErrorTitle')}</span>
      <p class="lp-empty-text">${esc(err.message)}</p>
      <p style="margin:18px 0 0"><button class="lp-btn" type="button" id="lpRetry">${icon('refresh')} ${pair('reload')}</button></p>
    </div></div>`;
    document.getElementById('lpRetry')?.addEventListener('click', () => location.reload());
    return;
  }

  applyPaperTone(state.site.paperTone, state.site.paperColor);
  applySiteFonts(state.site, state.fonts);
  document.documentElement.lang = locale() === 'ja' ? 'ja' : locale() === 'zh' ? 'zh-CN' : 'en';
  document.documentElement.dataset.locale = locale();
  appEl.classList.toggle('tone-bw', isBw());
  renderShell();
  bindGlobalEvents();
  onRoute();
}

function renderShell() {
  appEl.innerHTML = `
    <header class="lp-header" id="lpHeader">${headerHTML()}</header>
    <main id="lpView" tabindex="-1"></main>
    <footer class="lp-footer">${footerHTML()}</footer>`;
  viewEl = document.getElementById('lpView');
}

function computeNameUnits(text, fontSize) {
  let units = 0;
  for (const ch of text) {
    if (/[\u2E80-\u9FFF\uF900-\uFAFF]/.test(ch)) units += 1;
    else if (/[ilI1.,!:'\u00B7]/.test(ch)) units += 0.3;
    else units += 0.58;
  }
  return Math.max(128, Math.ceil(units * fontSize + 12));
}

let brandSeq = 0;
function brandLogoSVG(kind = 'header') {
  const raw = String(siteName()).trim() || '痴语。';
  if (state.site.logoImage) {
    return `<img class="lp-brand-img lp-brand-${kind}" src="${esc(state.site.logoImage)}" alt="${esc(raw)}">`;
  }
  const text = `${raw}${/[!！?？.。]$/.test(raw) ? '' : '!'}`;
  const width = computeNameUnits(text, 64);
  const id = `lpRough-${kind}-${++brandSeq}`;
  return `<svg class="lp-brand-svg lp-brand-${kind}" viewBox="0 0 ${width} 80" role="img" aria-label="${esc(raw)}">
    <defs>
      <filter id="${id}" x="-8%" y="-18%" width="116%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="5" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    <text x="2" y="58" filter="url(#${id})" style="font-family: var(--lp-display, 'Fraunces', 'Yu Mincho', 'Noto Serif JP', 'Songti SC', serif)" font-size="64" font-weight="800" letter-spacing="-1.6" fill="currentColor">${esc(text)}</text>
  </svg>`;
}

function headerHTML() {
  const site = state.site;
  const nav = layout().nav || {};
  const navSize = Math.max(100, Math.min(220, Number(nav.size) || 150));
  const navGap = Math.max(14, Math.min(72, Number(nav.gap) || 32));
  const showNumbers = nav.showNumbers === true;
  const brand = `<a class="lp-brand" href="/" data-link aria-label="${esc(siteName())} — ${esc(tr('navHome'))}">${brandLogoSVG('header')}</a>`;
  const navHTML = `<nav class="lp-nav" id="lpNav" aria-label="Main navigation" style="--lp-nav-scale: ${(navSize / 100).toFixed(2)}; --lp-nav-gap: ${navGap}px;">
    ${NAV_LINKS.map((l) => `<a href="${l.href}" data-link data-path="${l.href}"><span class="lp-nav-label">${pair(l.key)}</span>${showNumbers ? `<span class="lp-nav-n">${l.num}</span>` : ''}</a>`).join('')}
  </nav>`;
  const actions = `<div class="lp-header-actions">
        <button type="button" class="lp-search-trigger" id="lpSearchOpen" aria-label="${esc(tr('search'))}">${icon('search')}<span class="lp-search-trigger-label">${pair('search')}</span><kbd>/</kbd></button>
        <button type="button" class="lp-menu-btn" id="lpMenuBtn" aria-label="${esc(tr('menuOpen'))}" aria-expanded="false">${icon('menu')}</button>
      </div>`;
  if (layout().header?.style === 'inline') {
    return `<div class="lp-container lp-header-inner lp-header-inline">${brand}${navHTML}${actions}</div>`;
  }
  return `<div class="lp-container lp-header-stacked">
    <div class="lp-header-brandrow">${brand}</div>
    <div class="lp-header-navrow">${navHTML}${actions}</div>
  </div>`;
}

function footerHTML() {
  const site = state.site;
  const socials = (site.socials || []).map((s) => `<a href="${esc(s.url)}" ${externalAttrs(s.url)}>${esc(s.label)} ↗</a>`).join('');
  const note = site.footerText || site.aboutIntro || site.tagline || '';
  return `
    <div class="lp-container">
      <div class="lp-footer-pegs" aria-hidden="true"><span class="lp-peg-slot"></span><span class="lp-peg-round"></span><span class="lp-peg-slot"></span></div>
      <div class="lp-footer-main">
        <div class="lp-footer-brand">
          ${brandLogoSVG('footer')}
          <p>${esc(note)}</p>
        </div>
        <div class="lp-footer-cols">
          <div class="lp-footer-col">
            <h4>${pair('footerExplore')}</h4>
            ${NAV_LINKS.map((l) => `<a href="${l.href}" data-link>${pair(l.key)}</a>`).join('')}
            <button type="button" class="lp-footer-search">${pair('footerSearch')}</button>
          </div>
          <div class="lp-footer-col">
            <h4>${pair('footerElsewhere')}</h4>
            ${socials || `<a href="/about" data-link>${pair('navAbout')}</a>`}
          </div>
          <div class="lp-footer-col">
            <h4>${pair('footerContact')}</h4>
            ${site.contactEmail ? `<a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a>` : ''}
            <a href="/about#contact" data-link>${pair('footerCommission')}</a>
          </div>
        </div>
      </div>
      <div class="lp-footer-bottom">
        <span>© ${new Date().getFullYear()} ${esc(siteName())} · ${esc(site.ownerName || '')} · ALL RIGHTS RESERVED</span>
        <span>${esc(site.siteNameEn || 'FRAME BY FRAME')}</span>
      </div>
    </div>`;
}

function bindGlobalEvents() {
  document.addEventListener('click', onGlobalClick);
  window.addEventListener('popstate', () => onRoute());

  document.addEventListener('keydown', (e) => {
    const target = e.target;
    const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    if (e.key === 'Escape') {
      if (searchLayer) {
        closeSearch();
        return;
      }
      closeMenu();
      return;
    }
    if (!activeLightbox && ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) {
      e.preventDefault();
      openSearch();
    }
  });

  document.addEventListener('error', (e) => {
    const target = e.target;
    if (target && target.tagName === 'IMG' && !target.dataset.fallback) {
      target.dataset.fallback = '1';
      target.src = '/assets/fallback.svg';
    }
  }, true);

  // 悬停播放作品视频
  document.addEventListener('pointerover', (e) => {
    const host = e.target.closest && e.target.closest('.lp-work-media, .lp-plate-card');
    if (!host) return;
    const video = host.querySelector('video');
    if (video) video.play().catch(() => {});
  });
  document.addEventListener('pointerout', (e) => {
    const host = e.target.closest && e.target.closest('.lp-work-media, .lp-plate-card');
    if (!host || host.contains(e.relatedTarget)) return;
    const video = host.querySelector('video');
    if (video) {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
  });
}

function onGlobalClick(e) {
  const t = e.target;
  if (t.closest('#lpMenuBtn')) {
    toggleMenu();
    return;
  }
  if (t.closest('#lpSearchOpen') || t.closest('.lp-footer-search')) {
    e.preventDefault();
    openSearch();
    return;
  }
  const link = t.closest('a[data-link]');
  if (link && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    const href = link.getAttribute('href') || '';
    if (!href.startsWith('/') || href.startsWith('//')) return;
    e.preventDefault();
    if (searchLayer) closeSearch();
    closeMenu();
    const url = new URL(href, location.origin);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) {
      history.replaceState({}, '', href);
      scrollToHash(url.hash);
      return;
    }
    history.pushState({}, '', href);
    onRoute();
    return;
  }
  if (!t.closest || !t.closest('.lp-header')) closeMenu();
}

function toggleMenu(force) {
  const nav = document.getElementById('lpNav');
  const btn = document.getElementById('lpMenuBtn');
  if (!nav || !btn) return;
  const open = force !== undefined ? force : !nav.classList.contains('open');
  nav.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
  btn.setAttribute('aria-label', open ? tr('menuClose') : tr('menuOpen'));
  btn.innerHTML = icon(open ? 'close' : 'menu');
}
function closeMenu() {
  toggleMenu(false);
}

function scrollToHash(hash) {
  if (!hash) return;
  const el = document.getElementById(hash.replace(/^#/, ''));
  if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}

function currentPath() {
  const p = location.pathname.replace(/\/+$/, '');
  return p || '/';
}

async function onRoute() {
  cleanupRoute();
  const seq = ++routeSeq;
  const path = currentPath();
  const hash = location.hash;
  applyPageBackground(path);
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  updateActiveNav(path);
  closeMenu();
  resetTitle(path);

  if (path === '/') renderHome();
  else if (path === '/works') renderWorksPage(seq);
  else if (path === '/journal') renderJournal(seq);
  else if (path.startsWith('/journal/')) await renderArticle(decodeURIComponent(path.slice('/journal/'.length)), seq);
  else if (path === '/about') renderAbout();
  else renderNotFound();

  if (seq === routeSeq) {
    runReveal();
    if (hash) scrollToHash(hash);
  }
}

function cleanupRoute() {
  for (const fn of cleanups) {
    try {
      fn();
    } catch {
      /* ignore */
    }
  }
  cleanups = [];
  closeLightbox(false);
  closeSearch();
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  document.body.classList.remove('lp-lock');
}

function updateActiveNav(path) {
  const navPath = path.startsWith('/journal') ? '/journal' : path.startsWith('/works') ? '/works' : path;
  $all('#lpNav a[data-path]').forEach((a) => a.classList.toggle('active', a.dataset.path === navPath));
}

function setMeta(title, description) {
  document.title = title;
  if (description) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description);
  }
}

function resetTitle(path) {
  const site = state.site;
  if (path === '/') setMeta(site.seoTitle || `${siteName()} · ${site.siteNameEn || 'Layout Book'}`, site.seoDescription || site.tagline);
  else if (path === '/works') setMeta(`${pageTitlePlain('works')} · ${siteName()}`, site.galleryIntro);
  else if (path === '/journal') setMeta(`${pageTitlePlain('journal')} · ${siteName()}`, site.blogIntro);
  else if (path === '/about') setMeta(`${pageTitlePlain('about')} · ${siteName()}`, site.aboutIntro);
}

/* ==========================================================================
   小工具 / 通用模板
   ========================================================================== */

function runReveal() {
  if (revealObserver) revealObserver.disconnect();
  const els = $all('[data-reveal]:not(.in)');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -5% 0px', threshold: 0.04 });
  els.forEach((el) => revealObserver.observe(el));
}

function formatHeroTitle(raw = '') {
  const lines = String(raw || '').split(/\n/).filter((l) => l.trim() !== '');
  if (!lines.length) return '<span class="line">把每一帧，画成会呼吸的瞬间。</span>';
  return lines.map((line) => `<span class="line">${esc(line.trim()).replace(/\*(.+?)\*/g, '<em>$1</em>')}</span>`).join('');
}

function ymd(iso) {
  const d = dateParts(iso);
  return `${d.year}.${pad2(d.monthNum)}.${d.day}`;
}

function tagText(tags, limit = 3) {
  return (tags || []).slice(0, limit).map((t) => `#${esc(t)}`).join(' ');
}

function emptyBlock(title, text) {
  return `<div class="lp-empty" data-reveal><span class="lp-empty-title">${esc(title)}</span><p class="lp-empty-text">${esc(text)}</p></div>`;
}

function sectionHeadHTML(seq, kickerKey, titleHTML, linkKey, href) {
  return `
    <div class="lp-section-head" data-reveal>
      <div>
        <p class="lp-kicker"><span class="lp-seq">${esc(seq)}</span> ${pair(kickerKey)}</p>
        <h2 class="lp-section-title">${titleHTML}</h2>
      </div>
      ${href ? `<a class="lp-textlink" href="${href}" data-link>${pair(linkKey)} ${icon('arrow-right')}</a>` : ''}
    </div>`;
}

function pegsHTML(className = '') {
  return `<div class="lp-sheet-pegs ${className}" aria-hidden="true"><span class="lp-peg-slot"></span><span class="lp-peg-round"></span><span class="lp-peg-slot"></span></div>`;
}

function bannerHTML(src, label) {
  if (!src) return '';
  return `
    <div class="lp-banner" data-reveal>
      <div class="lp-banner-pegs" aria-hidden="true"><span class="lp-peg-slot"></span><span class="lp-peg-round"></span><span class="lp-peg-slot"></span></div>
      <div class="lp-banner-canvas">
        <img src="${esc(src)}" alt="${esc(label || '')}" loading="lazy">
        ${label ? `<span class="lp-banner-label">${esc(label)}</span>` : ''}
      </div>
    </div>`;
}

/* ==========================================================================
   首页
   ========================================================================== */

function renderHome() {
  const secs = (layout().home && Array.isArray(layout().home.sections) ? layout().home.sections : []).filter((s) => s.enabled);
  let seq = 0;
  const blocks = [];
  for (const sec of secs) {
    let inner = '';
    if (sec.type === 'hero') {
      inner = homeHeroHTML();
    } else if (sec.type === 'image') {
      inner = homeImageHTML(sec);
    } else if (sec.type === 'text') {
      inner = homeTextHTML(sec);
    } else {
      seq += 1;
      const n = pad2(seq);
      if (sec.type === 'works') inner = homeWorksHTML(sec, n);
      else if (sec.type === 'journal') inner = homeJournalHTML(sec, n);
      else if (sec.type === 'about') inner = homeAboutHTML(sec, n);
      else if (sec.type === 'tags') inner = homeTagsHTML(sec, n);
      else if (sec.type === 'ticker') inner = homeTickerHTML();
      else if (sec.type === 'search') inner = homeSearchHTML();
    }
    if (!inner || !inner.trim()) continue;
    const width = Math.max(4, Math.min(12, Number(sec.width) || 12));
    const scale = Math.max(70, Math.min(160, Number(sec.titleScale) || 100));
    blocks.push(`<div class="lp-home-block" data-block-type="${esc(sec.type)}" style="grid-column: span ${width}; --title-scale: ${(scale / 100).toFixed(2)};">${inner}</div>`);
  }
  if (!blocks.length) {
    blocks.push(`<div class="lp-home-block" data-block-type="hero" style="grid-column: span 12; --title-scale: 1;">${homeHeroHTML()}</div>`);
  }
  viewEl.innerHTML = `<div class="lp-home"><div class="lp-home-grid">${blocks.join('')}</div></div>`;
  viewEl.querySelector('#lpHomeSearchBtn')?.addEventListener('click', () => openSearch());
}

function homeImageHTML(sec) {
  const src = String(sec.src || '').trim();
  if (!src) return '';
  const caption = String(sec.caption || '').trim();
  const alt = caption || siteName();
  const img = `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`;
  const content = sec.link
    ? `<a href="${esc(sec.link)}" ${externalAttrs(sec.link)}>${img}</a>`
    : img;
  return `<section class="lp-section lp-container" data-home-section="image" data-home-id="${esc(sec.id || '')}">
    <figure class="lp-home-media" data-reveal>
      <div class="lp-home-media-frame">${content}</div>
      ${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}
    </figure>
  </section>`;
}

function homeTextHTML(sec) {
  const title = String(sec.title || '').trim();
  const body = String(sec.body || '').trim();
  if (!title && !body) return '';
  const paragraphs = body
    ? body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => `<p>${esc(line)}</p>`).join('')
    : '';
  return `<section class="lp-section lp-container" data-home-section="text" data-home-id="${esc(sec.id || '')}">
    <div class="lp-home-text" data-reveal>
      ${title ? `<h2 class="lp-home-text-title">${esc(title)}</h2>` : ''}
      ${paragraphs ? `<div class="lp-home-text-body">${paragraphs}</div>` : ''}
    </div>
  </section>`;
}

function homeHeroHTML() {
  const site = state.site;
  const hero = layout().hero || {};
  const showEyebrow = hero.showEyebrow === true;
  const showStats = hero.showStats === true;
  const showTitle = hero.showTitle !== false;
  const heroTitleText = String(site.heroTitle || '').trim();
  const pureTextRaw = String(hero.pureText || '').trim();
  const usePureText = hero.variant === 'text-only' && pureTextRaw !== '';
  const showText = hero.showText !== false && (usePureText || String(site.heroText || '').trim() !== '');
  const showActions = hero.showActions !== false;
  const showFoot = hero.showFoot === true;
  let copyInner = '';
  if (showEyebrow) {
    copyInner += `<div class="lp-hero-meta">
        <span class="lp-kicker">${esc(site.heroEyebrow || '2D ANIMATOR & ILLUSTRATOR')}</span>
        <span class="lp-meta-line"></span>
      </div>`;
  }
  if (showTitle && heroTitleText) copyInner += `<h1 class="lp-hero-title">${formatHeroTitle(site.heroTitle)}</h1>`;
  if (showText) {
    if (usePureText) {
      const paragraphs = pureTextRaw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<p>${esc(line)}</p>`)
        .join('');
      copyInner += `<div class="lp-hero-body">${paragraphs}</div>`;
    } else {
      copyInner += `<p class="lp-hero-text">${esc(site.heroText || '')}</p>`;
    }
  }
  if (showActions) {
    copyInner += `<div class="lp-hero-actions">
        <a class="lp-btn" href="/works" data-link>${pair('viewWorks')} ${icon('arrow-right')}</a>
        <a class="lp-textlink" href="/journal" data-link>${pair('readJournal')} ${icon('arrow-up-right')}</a>
      </div>`;
  }
  if (showFoot && (site.heroSticker || site.heroLocation)) {
    copyInner += `<div class="lp-hero-foot">
        ${site.heroSticker ? `<span class="lp-hero-stamp">${esc(site.heroSticker)}</span>` : ''}
        ${site.heroLocation ? `<span class="lp-hero-loc">${esc(site.heroLocation)}</span>` : ''}
      </div>`;
  }
  if (showStats) {
    copyInner += `<div class="lp-hero-stats">
        <span><b>${pad2(state.gallery.length)}</b><span class="lp-stat-label">${pair('statWorks')}</span></span>
        <span><b>${pad2(state.posts.length)}</b><span class="lp-stat-label">${pair('statNotes')}</span></span>
      </div>`;
  }
  const copy = copyInner ? `<div class="lp-hero-copy">${copyInner}</div>` : '';
  const customFont = Boolean(hero.font && hero.font !== 'default');
  const fontClass = customFont ? ' lp-hero-font-custom' : '';
  const fontStyle = customFont
    ? ` style="--hero-font: ${esc(fontFamilyStack(hero.font, 'display', state.fonts))};"`
    : '';

  if (hero.variant === 'text-only') {
    if (!copy) return '';
    return `<section class="lp-hero-section lp-hero-textonly-section${fontClass}"${fontStyle}><div class="lp-container lp-hero-textonly">${copy}</div></section>`;
  }
  const sheet = layoutSheetHTML();
  if (hero.variant === 'sheet-top') {
    return `<section class="lp-hero-section${fontClass}"${fontStyle}><div class="lp-container lp-hero-top">${copy}${sheet}</div></section>`;
  }
  if (!copy) {
    return `<section class="lp-hero-section${fontClass}"${fontStyle}><div class="lp-container lp-hero-top">${sheet}</div></section>`;
  }
  return `<section class="lp-hero-section${fontClass}"${fontStyle}><div class="lp-container lp-hero-grid">${copy}${sheet}</div></section>`;
}

function layoutSheetHTML() {
  const site = state.site;
  const hero = layout().hero || {};
  const wide = hero.aspect === '2.35:1';
  const ratio = wide ? '2.35 / 1' : '16 / 9';
  const label = wide ? '2.35 : 1' : '16 : 9';
  const image = site.heroImage || '/assets/default-hero.svg';
  const showGuides = hero.showGuides !== false;
  return `
    <div class="lp-layout-sheet">
      <span class="lp-sheet-crop tl"></span><span class="lp-sheet-crop tr"></span><span class="lp-sheet-crop bl"></span><span class="lp-sheet-crop br"></span>
      ${hero.showPegs !== false ? pegsHTML('') : ''}
      <div class="lp-sheet-topbar">
        <span class="lp-sheet-field"># <b>01</b></span>
        <span class="lp-sheet-field">C. <b>02</b></span>
        <span class="lp-sheet-spacer"></span>
        ${hero.showTimeBar !== false ? `<span class="lp-sheet-time">TIME <span class="lp-bracket">[</span> 12 <span class="lp-plus">+</span> 00 <span class="lp-bracket">]</span></span>` : ''}
        <span class="lp-sheet-brand">${esc(site.siteNameEn || 'LAYOUT')} STUDIO<small>LAYOUT SHEET</small></span>
      </div>
      <div class="lp-sheet-canvas" style="--sheet-ratio: ${ratio};">
        <img src="${esc(image)}" alt="${esc(site.ownerName || siteName())} — layout sheet">
        ${showGuides ? `<span class="lp-sheet-guides"><span class="lp-guide-v"></span><span class="lp-guide-h"></span><span class="lp-guide-safe"></span></span>` : ''}
      </div>
      <div class="lp-sheet-foot">
        <span>Layout 01 / ${label}</span>
        <span>Frame 001 — 024</span>
        <span>${esc(site.tagline || '2D Animation')}</span>
      </div>
    </div>`;
}

function mediaInnerHTML(item) {
  if (item.type === 'video') {
    return `<video muted loop playsinline preload="metadata" ${item.poster ? `poster="${esc(item.poster)}"` : ''} src="${esc(item.media)}"></video><span class="lp-play">${icon('play')}</span>`;
  }
  return `<img src="${esc(item.media)}" alt="${esc(item.title)}" loading="lazy">`;
}

function workCatId(item) {
  return item && item.category ? String(item.category) : '__uncategorized';
}

function workCategoriesList() {
  const base = (Array.isArray(state.site.workCategories) && state.site.workCategories.length
    ? state.site.workCategories
    : []
  ).map((c) => ({ ...c }));
  const ids = new Set(base.map((c) => c.id));
  for (const item of state.gallery) {
    const id = item.category || '';
    if (id && !ids.has(id)) {
      base.push({ id, name: id, label: '' });
      ids.add(id);
    }
  }
  if (state.gallery.some((g) => !g.category) && !ids.has('__uncategorized')) {
    base.push({ id: '__uncategorized', name: tr('categoryOther'), label: 'その他', uncategorized: true });
  }
  return base;
}

function categoryHTML(cat) {
  const l = locale();
  if (l === 'ja') return esc(cat.label || cat.name || cat.id);
  if (l === 'zh' || l === 'en') return esc(cat.name || cat.label || cat.id);
  return `<span class="lp-en">${esc(cat.name || cat.id)}</span>${cat.label ? `<span class="lp-ja">${esc(cat.label)}</span>` : ''}`;
}

function featuredFirst(list) {
  return [...list.filter((g) => g.featured), ...list.filter((g) => !g.featured)];
}

function plateCardHTML(item, index) {
  return `
    <a class="lp-plate-card" href="/works?open=${encodeURIComponent(item.id)}" data-link data-reveal style="--d:${Math.min(index * 0.06, 0.22)}s">
      <div class="lp-plate-frame">
        <div class="lp-plate-media">${mediaInnerHTML(item)}</div>
        <span class="lp-plate-no">Cut ${pad2(index + 1)}</span>
        <span class="lp-plate-arrow">${icon('arrow-up-right')}</span>
      </div>
      <div class="lp-plate-meta">
        <h3>${esc(item.title)}</h3>
      </div>
    </a>`;
}

function homeWorksHTML(section, seq) {
  const cols = Math.max(1, Math.min(4, Number(section.columns) || 3));
  const count = Math.max(2, Math.min(12, Number(section.count) || 3));
  const mode = section.mode === 'all' ? 'all' : 'grouped';
  const showTitle = section.showTitle === true;
  const head = showTitle ? sectionHeadHTML(seq, 'kickerSelectedWorks', pageTitleHTML('works'), 'viewAll', '/works') : '';
  let body = '';
  if (!state.gallery.length) {
    body = emptyBlock(tr('worksEmptyTitle'), tr('worksEmptyText'));
  } else if (mode === 'all') {
    const list = featuredFirst(state.gallery).slice(0, count);
    const cats = showTitle ? workCategoriesList().filter((c) => state.gallery.some((g) => workCatId(g) === c.id)) : [];
    const catNav = showTitle && cats.length
      ? `<div class="lp-home-categories">${cats.map((c) => `<a class="lp-cat-link" href="/works?category=${encodeURIComponent(c.id)}" data-link>${categoryHTML(c)}</a>`).join('')}</div>`
      : '';
    body = `${catNav}<div class="lp-plate-grid" style="--cols:${cols};">${list.map((item, i) => plateCardHTML(item, i)).join('')}</div>`;
  } else {
    const groups = workCategoriesList()
      .map((cat) => ({ cat, all: state.gallery.filter((g) => workCatId(g) === cat.id) }))
      .filter((group) => group.all.length);
    if (!groups.length) {
      body = emptyBlock(tr('worksEmptyTitle'), tr('worksEmptyText'));
    } else if (showTitle) {
      body = groups.map(({ cat, all }, gi) => {
        const list = featuredFirst(all).slice(0, count);
        return `
          <section class="lp-category-group" data-home-category="${esc(cat.id)}">
            <div class="lp-category-head">
              <div class="lp-category-left">
                <span class="lp-category-index">${pad2(gi + 1)}</span>
                <h3 class="lp-category-title">${categoryHTML(cat)}</h3>
              </div>
              <div class="lp-category-meta">
                <span class="lp-category-num">${pad2(all.length)} works</span>
                <a class="lp-textlink" href="/works?category=${encodeURIComponent(cat.id)}" data-link>${pair('viewAll')} ${icon('arrow-right')}</a>
              </div>
            </div>
            <div class="lp-plate-grid" style="--cols:${cols};">${list.map((item, i) => plateCardHTML(item, i)).join('')}</div>
          </section>`;
      }).join('');
    } else {
      // 首页不显示 Works / Animation / Comic / Illustration 等标题：把各栏目图片合成一组网格
      const list = groups.flatMap(({ all }) => featuredFirst(all).slice(0, count));
      body = `<div class="lp-plate-grid" style="--cols:${cols};">${list.map((item, i) => plateCardHTML(item, i)).join('')}</div>`;
    }
  }
  return `<section class="lp-section lp-container" data-home-section="works">${head}${body}</section>`;
}

function xsheetHTML(posts, { showCovers = false, seqOffset = 0 } = {}) {
  const headCells = [
    '<span>SC</span>',
    showCovers ? '<span class="lp-xcover"></span>' : '',
    '<span class="lp-xd">Date</span>',
    '<span class="lp-xt">Title / タイトル</span>',
    '<span class="lp-x-tags">Tags / タグ</span>',
    '<span class="lp-xtime">Time</span>'
  ].join('');
  const rows = posts.map((post, i) => {
    const d = dateParts(post.publishedAt);
    return `
      <a class="lp-xrow" href="/journal/${encodeURIComponent(post.slug)}" data-link>
        <span class="lp-sc">${pad2(seqOffset + i + 1)}</span>
        ${showCovers ? `<span class="lp-xcover">${post.cover ? `<img src="${esc(post.cover)}" alt="" loading="lazy">` : ''}</span>` : ''}
        <span class="lp-xd">${d.year}.${pad2(d.monthNum)}.${d.day}</span>
        <span class="lp-xt">${esc(post.title)}</span>
        <span class="lp-x-tags">${(post.tags || []).slice(0, 3).map((t) => `#${esc(t)}`).join(' ') || '—'}</span>
        <span class="lp-xtime">${post.readingTime || 1} min</span>
      </a>`;
  }).join('');
  return `<div class="lp-xsheet${showCovers ? ' has-covers' : ''}"><div class="lp-xhead">${headCells}</div>${rows}</div>`;
}

function journalListHTML(posts) {
  return `<div class="lp-note-list">${posts.map((post, i) => {
    const d = dateParts(post.publishedAt);
    return `
      <a class="lp-note-row" href="/journal/${encodeURIComponent(post.slug)}" data-link data-reveal style="--d:${Math.min(i * 0.05, 0.2)}s">
        <div class="lp-note-date"><span class="day">${d.day}</span><span class="month">${d.month} ${d.year}</span></div>
        <div class="lp-note-main">
          <div class="lp-x-tags">${(post.tags || []).slice(0, 3).map((t) => `#${esc(t)}`).join(' ')}</div>
          <h3 class="lp-note-title">${esc(post.title)}</h3>
          <p class="lp-note-excerpt">${esc(post.excerpt)}</p>
        </div>
        <div class="lp-note-thumb">${post.cover ? `<img src="${esc(post.cover)}" alt="" loading="lazy">` : ''}</div>
      </a>`;
  }).join('')}</div>`;
}

function homeJournalHTML(section, seq) {
  const count = Math.max(1, Math.min(8, Number(section.count) || 3));
  const posts = state.posts.slice(0, count);
  const head = sectionHeadHTML(seq, 'kickerLatestNotes', pageTitleHTML('journal'), 'readAll', '/journal');
  const body = posts.length
    ? section.style === 'list' ? journalListHTML(posts) : xsheetHTML(posts)
    : emptyBlock(tr('noPostsTitle'), tr('noPostsText'));
  return `<section class="lp-section lp-container" data-home-section="journal">${head}${body}</section>`;
}

function homeAboutHTML(section, seq) {
  const site = state.site;
  const img = site.aboutImage || site.avatar || '/assets/default-about.svg';
  const skills = (site.aboutSkills || []).slice(0, 5);
  return `
    <section class="lp-section lp-container" data-home-section="about">
      <div class="lp-about-window${section.variant === 'right' ? ' is-flipped' : ''}" data-reveal>
        <div class="lp-about-portrait">
          <div class="lp-portrait-sheet">
            <div class="lp-portrait-pegs" aria-hidden="true"><span class="lp-peg-slot"></span><span class="lp-peg-round"></span><span class="lp-peg-slot"></span></div>
            <div class="lp-portrait-img"><img src="${esc(img)}" alt="${esc(site.ownerName || '')}"></div>
            <span class="lp-portrait-tag">Staff / 01</span>
          </div>
          <p class="lp-portrait-note">${esc(site.ownerName || '')} · ${esc(site.heroLocation || site.tagline || '')}</p>
        </div>
        <div class="lp-about-copy">
          <p class="lp-kicker"><span class="lp-seq">${esc(seq)}</span> ${pair('kickerProfile')}</p>
          <h2 class="lp-about-title">${pageTitleHTML('about')}</h2>
          <p class="lp-about-text">${esc(site.aboutIntro || '')}</p>
          ${skills.length ? `<div class="lp-about-chips">${skills.map((s) => `<span class="lp-about-chip">${esc(s)}</span>`).join('')}</div>` : ''}
          <a class="lp-textlink" href="/about" data-link>${pair('moreAbout')} ${icon('arrow-right')}</a>
        </div>
      </div>
    </section>`;
}

function homeTagsHTML(section, seq) {
  const counts = new Map();
  for (const post of state.posts) {
    for (const tag of post.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, Math.max(4, Math.min(24, Number(section.count) || 12)));
  if (!tags.length) return '';
  return `
    <section class="lp-section lp-section-slim lp-container" data-home-section="tags">
      <div class="lp-section-head" data-reveal>
        <div>
          <p class="lp-kicker"><span class="lp-seq">${esc(seq)}</span> ${pair('kickerIndex')}</p>
          <h2 class="lp-section-title">${pair('tagsTitle')}</h2>
        </div>
      </div>
      <div class="lp-tag-cloud">
        ${tags.map(([tag, count]) => `<a class="lp-tag" href="/journal?tag=${encodeURIComponent(tag)}" data-link>#${esc(tag)}<i>${count}</i></a>`).join('')}
      </div>
    </section>`;
}

function homeTickerHTML() {
  const items = state.site.ticker || [];
  if (!items.length) return '';
  const group = `<div class="lp-ticker-group">${items.map((t) => `<span class="lp-ticker-item"><span class="mark">※</span><span>${esc(t)}</span></span>`).join('')}</div>`;
  return `<div class="lp-ticker" aria-hidden="true"><div class="lp-ticker-track">${group}${group}</div></div>`;
}

function homeSearchHTML() {
  return `
    <section class="lp-section lp-section-slim lp-container" data-home-section="search">
      <button type="button" class="lp-home-search-btn" id="lpHomeSearchBtn" data-reveal>
        <span class="lp-home-search-label">${pair('homeSearchTitle')}</span>
        <span class="lp-home-search-line">${pair('homeSearchLead')}</span>
        ${icon('search')}
      </button>
    </section>`;
}

/* ==========================================================================
   通用内页页头
   ========================================================================== */

function pageHeadHTML({ eyebrow = '', title = '', titleHtml = '', localTitle = '', intro = '', banner = '', count = null, countLabel = '', meta = [], label = '' } = {}) {
  const hasMeta = count !== null || (meta && meta.length);
  return `
    <header class="lp-page-head lp-container">
      <div class="lp-page-head-inner">
        <div class="lp-page-head-copy">
          <p class="lp-kicker">${esc(eyebrow)}</p>
          <h1 class="lp-page-title">${titleHtml || esc(title)}</h1>
          ${localTitle ? `<p class="lp-page-local">${esc(localTitle)}</p>` : ''}
          <p class="lp-page-intro">${esc(intro)}</p>
        </div>
        ${hasMeta ? `<div class="lp-page-meta">
          ${count !== null ? `<div class="lp-count-box"><span>${countLabel || ''}</span><strong>${pad2(count)}</strong></div>` : ''}
          ${meta && meta.length ? `<div class="lp-tech-list">${meta.map((m) => `<span>${esc(m)}</span>`).join('')}</div>` : ''}
        </div>` : ''}
      </div>
      ${banner ? bannerHTML(banner, label) : ''}
    </header>`;
}

function showBanners() {
  return layout().pages?.showBanners !== false;
}

/* ==========================================================================
   作品画廊
   ========================================================================== */

function workTileHTML(item, index) {
  const inner = item.type === 'video'
    ? `<video muted loop playsinline preload="metadata" ${item.poster ? `poster="${esc(item.poster)}"` : ''} src="${esc(item.media)}"></video><span class="lp-play">${icon('play')}</span>`
    : `<img src="${esc(item.media)}" alt="${esc(item.title)}" loading="lazy">`;
  return `
    <article class="lp-work-tile" data-reveal style="--d:${Math.min(index * 0.04, 0.2)}s">
      <button type="button" class="lp-work-media" data-work-id="${esc(item.id)}" aria-label="查看作品：${esc(item.title)}">
        <span class="lp-work-inner">
          ${inner}
          <span class="lp-plate-no">Cut ${pad2(index + 1)}</span>
          <span class="lp-work-overlay">
            <span class="lp-work-view">${icon('zoom-in')}</span>
          </span>
        </span>
      </button>
      <div class="lp-work-meta">
        <h3>${esc(item.title)}</h3>
      </div>
    </article>`;
}

function workCategoryById(id) {
  return workCategoriesList().find((c) => c.id === id) || { id: '__uncategorized', name: tr('categoryOther'), label: 'その他' };
}

function renderWorksPage(seq) {
  const site = state.site;
  const cfg = layout().gallery || {};
  const params = new URLSearchParams(location.search);
  const openId = params.get('open');
  const showTagFilter = cfg.showTagFilter === true;
  const allTags = showTagFilter ? [...new Set(state.gallery.flatMap((g) => g.tags || []))] : [];
  const allCats = workCategoriesList();
  let activeCategory = params.get('category') || '';
  if (activeCategory && !allCats.some((c) => c.id === activeCategory)) activeCategory = '';
  let activeTag = showTagFilter ? params.get('tag') || '' : '';
  if (activeTag && !allTags.includes(activeTag)) activeTag = '';

  viewEl.innerHTML = `
    <div class="lp-page">
      ${pageHeadHTML({
        eyebrow: site.galleryEyebrow || 'PORTFOLIO / 作品画廊',
        titleHtml: pageTitleHTML('works'),
        localTitle: pageLocalTitle('works'),
        intro: site.galleryIntro || '',
        banner: showBanners() ? site.galleryBanner : '',
        count: state.gallery.length,
        countLabel: pair('countWorks'),
        meta: ['Layout Book', 'Selected Work'],
        label: 'Portfolio'
      })}
      <section class="lp-container lp-works-section">
        <div class="lp-works-toolbar" data-reveal>
          <div class="lp-works-filters">
            <div class="lp-filter-line">
              <span class="lp-filter-label">${pair('worksCategories')}</span>
              <div class="lp-filter-row" id="lpWorksCategories">
                <button type="button" class="lp-chip ${!activeCategory ? 'active' : ''}" data-category="">${pair('worksAll')}</button>
                ${allCats.map((c) => `<button type="button" class="lp-chip ${activeCategory === c.id ? 'active' : ''}" data-category="${esc(c.id)}">${categoryHTML(c)}</button>`).join('')}
              </div>
            </div>
            ${showTagFilter ? `<div class="lp-filter-line">
              <span class="lp-filter-label">${pair('worksTags')}</span>
              <div class="lp-filter-row" id="lpWorksFilters">
                <button type="button" class="lp-chip ${!activeTag ? 'active' : ''}" data-tag="">${pair('worksAll')}</button>
                ${allTags.map((t) => `<button type="button" class="lp-chip ${activeTag === t ? 'active' : ''}" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}
              </div>
            </div>` : ''}
          </div>
        </div>
        <div class="lp-works-grid" id="lpWorksGrid"></div>
      </section>
    </div>`;

  const grid = document.getElementById('lpWorksGrid');
  const categoryFilters = document.getElementById('lpWorksCategories');
  const tagFilters = document.getElementById('lpWorksFilters');
  const cols = Math.max(1, Math.min(4, Number(cfg.columns) || 2));
  const style = cfg.style === 'grid' ? 'is-grid' : 'is-masonry';

  const syncUrl = () => {
    const sp = new URLSearchParams();
    if (activeCategory) sp.set('category', activeCategory);
    if (activeTag) sp.set('tag', activeTag);
    const qs = sp.toString();
    history.replaceState({}, '', `/works${qs ? `?${qs}` : ''}`);
  };

  const paint = () => {
    currentWorks = state.gallery.filter((g) => {
      if (activeCategory && workCatId(g) !== activeCategory) return false;
      if (activeTag && !(g.tags || []).includes(activeTag)) return false;
      return true;
    });
    grid.className = `lp-works-grid ${style}`;
    grid.style.setProperty('--cols', String(cols));
    grid.innerHTML = currentWorks.length
      ? currentWorks.map((item, i) => workTileHTML(item, i)).join('')
      : `<div class="lp-empty" style="column-span:all">${icon('image')}<span class="lp-empty-title">${pair('worksSearchEmptyTitle')}</span><p class="lp-empty-text">${esc(tr('worksSearchEmptyText'))}</p><p style="margin:16px 0 0"><button type="button" class="lp-btn" id="lpClearWorks">${icon('refresh')} ${pair('clearFilters')}</button></p></div>`;
    const clear = document.getElementById('lpClearWorks');
    if (clear) {
      clear.addEventListener('click', () => {
        activeCategory = '';
        activeTag = '';
        categoryFilters.querySelectorAll('.lp-chip').forEach((c) => c.classList.toggle('active', !c.dataset.category));
        tagFilters?.querySelectorAll('.lp-chip').forEach((c) => c.classList.toggle('active', !c.dataset.tag));
        syncUrl();
        paint();
      });
    }
    syncUrl();
    runReveal();
  };

  categoryFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('.lp-chip');
    if (!chip) return;
    activeCategory = chip.dataset.category || '';
    categoryFilters.querySelectorAll('.lp-chip').forEach((c) => c.classList.toggle('active', c === chip));
    paint();
  });
  tagFilters?.addEventListener('click', (e) => {
    const chip = e.target.closest('.lp-chip');
    if (!chip) return;
    activeTag = chip.dataset.tag || '';
    tagFilters.querySelectorAll('.lp-chip').forEach((c) => c.classList.toggle('active', c === chip));
    paint();
  });

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-work-id]');
    if (!btn) return;
    const idx = currentWorks.findIndex((w) => w.id === btn.dataset.workId);
    if (idx >= 0) openLightbox(currentWorks, idx);
  });

  paint();

  if (openId) {
    const idx = currentWorks.findIndex((w) => w.id === openId);
    if (idx >= 0) setTimeout(() => { if (seq === routeSeq) openLightbox(currentWorks, idx); }, 80);
  }
}

/* ==========================================================================
   灯箱
   ========================================================================== */

function openLightbox(list, startIndex, opts = {}) {
  closeLightbox(false);
  const lb = document.createElement('div');
  lb.className = `lp-lightbox${toneClass()}`;
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Work preview');
  document.body.appendChild(lb);
  let idx = startIndex;

  const paint = () => {
    const item = list[idx];
    lb.innerHTML = `
      <div class="lp-lightbox-backdrop" data-lb="close"></div>
      <div class="lp-lightbox-panel">
        <div class="lp-lightbox-media">
          ${item.type === 'video'
            ? `<video src="${esc(item.media)}" controls autoplay playsinline ${item.poster ? `poster="${esc(item.poster)}"` : ''}></video>`
            : `<img src="${esc(item.media)}" alt="${esc(item.title)}">`}
          <button type="button" class="lp-lb-nav lp-lb-prev" data-lb="prev" aria-label="Previous work" ${idx <= 0 ? 'disabled' : ''}>${icon('chevron-left')}</button>
          <button type="button" class="lp-lb-nav lp-lb-next" data-lb="next" aria-label="Next work" ${idx >= list.length - 1 ? 'disabled' : ''}>${icon('chevron-right')}</button>
        </div>
        <aside class="lp-lightbox-info">
          <button type="button" class="lp-lightbox-close" data-lb="close" aria-label="Close">${icon('close')}</button>
          <p class="lp-kicker lp-lb-eyebrow">${categoryHTML(workCategoryById(workCatId(item)))}</p>
          <h2>${esc(item.title)}</h2>
          ${item.description ? `<p class="lp-lb-desc">${esc(item.description)}</p>` : ''}
          <div class="lp-tag-cloud">
            ${(item.tags || []).map((t) => `<a class="lp-tag" href="/works?tag=${encodeURIComponent(t)}" data-link>#${esc(t)}</a>`).join('')}
          </div>
          ${item.link ? `<a class="lp-lb-link" href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">View project / 詳細を見る ${icon('external')}</a>` : ''}
          <div class="lp-lb-count">${pad2(idx + 1)} / ${pad2(list.length)}</div>
        </aside>
      </div>`;
  };
  paint();
  document.body.classList.add('lp-lock');

  const go = (delta) => {
    const next = idx + delta;
    if (next < 0 || next >= list.length) return;
    idx = next;
    paint();
    if (typeof opts.onIndexChange === 'function') opts.onIndexChange(list[idx]);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
  };
  lb.addEventListener('click', (e) => {
    const act = e.target.closest('[data-lb]')?.dataset.lb;
    if (act === 'close') closeLightbox();
    else if (act === 'prev') go(-1);
    else if (act === 'next') go(1);
  });
  document.addEventListener('keydown', onKey);
  activeLightbox = { el: lb, onKey, onClose: opts.onClose };
}

function closeLightbox(runCallback = true) {
  if (!activeLightbox) return;
  const { el, onKey, onClose } = activeLightbox;
  activeLightbox = null;
  document.removeEventListener('keydown', onKey);
  el.remove();
  if (!searchLayer) document.body.classList.remove('lp-lock');
  if (runCallback && typeof onClose === 'function') onClose();
}

/* ==========================================================================
   站内搜索
   ========================================================================== */

function openSearch(initial = '') {
  if (searchLayer) closeSearch();
  closeMenu();
  const sheet = document.createElement('div');
  sheet.className = `lp-search-layer${toneClass()}`;
  sheet.innerHTML = `
    <div class="lp-search-backdrop" data-search-close></div>
    <div class="lp-search-sheet" role="dialog" aria-modal="true" aria-label="${esc(tr('searchOverlayTitle'))}">
      <div class="lp-search-head">
        <span class="lp-kicker">${pair('searchOverlayTitle')}</span>
        <button type="button" class="lp-search-close" data-search-close>${pair('closeEsc')}</button>
      </div>
      <form class="lp-search-form" id="lpSearchForm" role="search">
        <span class="lp-search-glyph">${icon('search')}</span>
        <input class="lp-search-input" id="lpSearchInput" type="search" placeholder="${esc(tr('searchPlaceholder'))}" autocomplete="off" spellcheck="false" aria-label="${esc(tr('searchFieldLabel'))}">
        <button type="submit" hidden></button>
      </form>
      <div class="lp-search-hintline">${esc(tr('searchHint'))}</div>
      <div class="lp-search-results" id="lpSearchResults"></div>
      <div class="lp-search-foot">
        <span>${esc(siteName())} / ${esc(tr('contentIndex'))}</span>
        <span>${state.posts.length} ${esc(tr('groupNotes'))} · ${state.gallery.length} ${esc(tr('groupPlates'))}</span>
      </div>
    </div>`;
  document.body.appendChild(sheet);
  document.body.classList.add('lp-lock');
  searchLayer = sheet;

  const input = sheet.querySelector('#lpSearchInput');
  const results = sheet.querySelector('#lpSearchResults');

  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-search-close]')) {
      closeSearch();
      return;
    }
    if (e.target.closest('a[data-link]')) {
      closeSearch();
    }
  });
  sheet.addEventListener('submit', (e) => e.preventDefault());

  input.addEventListener('input', () => {
    const value = input.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(value), 180);
  });
  sheet.querySelector('#lpSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(searchTimer);
    runSearch(input.value);
  });

  if (initial) {
    input.value = initial;
    runSearch(initial);
  } else {
    renderSearchSuggestions(results);
  }
  setTimeout(() => input.focus({ preventScroll: true }), 40);
}

function closeSearch() {
  clearTimeout(searchTimer);
  searchTimer = null;
  if (!searchLayer) return;
  searchLayer.remove();
  searchLayer = null;
  if (!activeLightbox) document.body.classList.remove('lp-lock');
}

function renderSearchSuggestions(container) {
  const counts = new Map();
  for (const post of state.posts) {
    for (const tag of post.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
  container.innerHTML = `
    <div class="lp-search-suggest">
      <p class="lp-search-suggest-title">${pair('popularTags')}</p>
      <div class="lp-tag-cloud">
        ${tags.map(([tag, count]) => `<a class="lp-tag" href="/journal?tag=${encodeURIComponent(tag)}" data-link>#${esc(tag)}<i>${count}</i></a>`).join('') || '<span class="lp-hint">—</span>'}
      </div>
      <div class="lp-search-quicklinks">
        <a class="lp-textlink" href="/journal" data-link>${pair('searchQuickJournal')} ${icon('arrow-right')}</a>
        <a class="lp-textlink" href="/works" data-link>${pair('searchQuickWorks')} ${icon('arrow-right')}</a>
        <a class="lp-textlink" href="/about" data-link>${pair('searchQuickAbout')} ${icon('arrow-right')}</a>
      </div>
    </div>`;
}

async function runSearch(rawQuery) {
  if (!searchLayer) return;
  const q = String(rawQuery || '').trim();
  const results = searchLayer.querySelector('#lpSearchResults');
  if (!q) {
    renderSearchSuggestions(results);
    return;
  }
  const token = ++searchToken;
  results.innerHTML = `<div class="lp-search-empty">${esc(tr('searching'))} 「${esc(q)}」…</div>`;
  let data;
  try {
    data = await staticSearch(q);
  } catch (err) {
    if (token !== searchToken) return;
    results.innerHTML = `<div class="lp-search-empty"><b>${pair('searchUnavailable')}</b>${esc(err.message)}</div>`;
    return;
  }
  if (token !== searchToken || !searchLayer) return;
  renderSearchResults(results, data);
}

function renderSearchResults(container, data) {
  const postCount = data.posts.length;
  const workCount = data.works.length;
  if (!postCount && !workCount) {
    container.innerHTML = `<div class="lp-search-empty"><b>${esc(tr('noResultsFor'))} 「${esc(data.query)}」</b>${esc(tr('noResultsHint'))}</div>
      <div class="lp-search-quicklinks" style="justify-content:center">
        <a class="lp-textlink" href="/journal" data-link>${pair('searchQuickJournal')} ${icon('arrow-right')}</a>
        <a class="lp-textlink" href="/works" data-link>${pair('searchQuickWorks')} ${icon('arrow-right')}</a>
      </div>`;
    return;
  }
  let html = '';
  if (postCount) {
    html += `<div class="lp-search-group">
      <p class="lp-search-group-title"><span>${pair('groupNotes')}</span><span>${pad2(postCount)}</span></p>
      ${data.posts.map((p, i) => `
        <a class="lp-search-item" href="/journal/${encodeURIComponent(p.slug)}" data-link>
          <span class="lp-search-item-no">${pad2(i + 1)}</span>
          <span class="lp-search-item-body">
            <span class="lp-search-item-title">${esc(p.title)}</span>
            <span class="lp-search-item-snippet">${esc(p.snippet || p.excerpt)}</span>
            <span class="lp-search-item-meta">${esc(ymd(p.publishedAt))} · ${p.readingTime || 1} ${esc(tr('minRead'))} ${(p.tags || []).length ? ` · ${p.tags.slice(0, 3).map((t) => `#${esc(t)}`).join(' ')}` : ''}</span>
          </span>
        </a>`).join('')}
    </div>`;
  }
  if (workCount) {
    html += `<div class="lp-search-group">
      <p class="lp-search-group-title"><span>${pair('groupPlates')}</span><span>${pad2(workCount)}</span></p>
      ${data.works.map((w, i) => `
        <a class="lp-search-item" href="/works?open=${encodeURIComponent(w.id)}" data-link>
          <span class="lp-search-item-no">${pad2(i + 1)}</span>
          <span class="lp-search-item-body">
            <span class="lp-search-item-title">${esc(w.title)}</span>
            ${w.snippet ? `<span class="lp-search-item-snippet">${esc(w.snippet)}</span>` : ''}
            <span class="lp-search-item-meta">${w.mediaType === 'video' ? esc(tr('mediaVideo')) : esc(tr('mediaImage'))}${w.categoryName ? ` · ${esc(w.categoryName)}` : ''} ${(w.tags || []).length ? ` · ${w.tags.slice(0, 3).map((t) => `#${esc(t)}`).join(' ')}` : ''}</span>
          </span>
          <span class="lp-search-item-thumb">${w.mediaType === 'video' ? `<video muted loop playsinline preload="metadata" ${w.poster ? `poster="${esc(w.poster)}"` : ''} src="${esc(w.media)}"></video>` : `<img src="${esc(w.media)}" alt="" loading="lazy">`}</span>
        </a>`).join('')}
    </div>`;
  }
  container.innerHTML = html;
}

/* ==========================================================================
   手记列表页
   ========================================================================== */

function journalCardsHTML(posts) {
  const cfg = layout().journal || {};
  const withCovers = Boolean(cfg.showCovers);
  return `<div class="lp-journal-cards">${posts.map((post, i) => {
    const d = dateParts(post.publishedAt);
    return `
      <a class="lp-journal-card" href="/journal/${encodeURIComponent(post.slug)}" data-link data-reveal style="--d:${Math.min(i * 0.05, 0.22)}s">
        ${withCovers && post.cover ? `<div class="lp-journal-card-media"><img src="${esc(post.cover)}" alt="${esc(post.coverAlt || post.title)}" loading="lazy"></div>` : ''}
        <div class="lp-journal-card-date">${d.year}.${pad2(d.monthNum)}.${d.day} · ${post.readingTime || 1} ${esc(tr('minRead'))}</div>
        <h3 class="lp-journal-card-title">${esc(post.title)}</h3>
        <p class="lp-journal-card-excerpt">${esc(post.excerpt)}</p>
        <div class="lp-journal-card-tags">${(post.tags || []).map((t) => `#${esc(t)}`).join(' ') || '—'}</div>
      </a>`;
  }).join('')}</div>`;
}

function renderJournal(seq) {
  const site = state.site;
  const cfg = layout().journal || {};
  const params = new URLSearchParams(location.search);
  const showTagFilter = cfg.showTagFilter === true;
  const allTags = [...new Set(state.posts.flatMap((p) => p.tags || []))];
  let activeTag = params.get('tag') || '';
  let query = params.get('q') || '';
  if (activeTag && !allTags.includes(activeTag)) activeTag = '';

  viewEl.innerHTML = `
    <div class="lp-page">
      ${pageHeadHTML({
        eyebrow: site.blogEyebrow || 'BLOG / 作画メモ',
        titleHtml: pageTitleHTML('journal'),
        localTitle: pageLocalTitle('journal'),
        intro: site.blogIntro || '',
        banner: showBanners() ? site.blogBanner : '',
        count: state.posts.length,
        countLabel: pair('countNotes'),
        meta: ['Blog', 'Field Notes'],
        label: 'Blog'
      })}
      <section class="lp-container lp-journal-section">
        <div class="lp-toolbar${showTagFilter ? '' : ' is-search-only'}" data-reveal>
          ${showTagFilter ? `<div class="lp-filter-row" id="lpJournalFilters">
            <button type="button" class="lp-chip ${!activeTag ? 'active' : ''}" data-tag="">${pair('worksAll')}</button>
            ${allTags.map((t) => `<button type="button" class="lp-chip ${activeTag === t ? 'active' : ''}" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}
          </div>` : ''}
          <label class="lp-searchbox">
            <span class="visually-hidden">${esc(tr('searchFieldLabel'))}</span>
            ${icon('search')}
            <input id="lpJournalSearch" type="search" placeholder="${esc(tr('journalSearchPlaceholder'))}" value="${esc(query)}" autocomplete="off">
          </label>
        </div>
        <div id="lpJournalList"></div>
      </section>
    </div>`;

  const filters = document.getElementById('lpJournalFilters');
  const listEl = document.getElementById('lpJournalList');
  const input = document.getElementById('lpJournalSearch');

  const syncUrl = () => {
    const sp = new URLSearchParams();
    if (activeTag) sp.set('tag', activeTag);
    if (query.trim()) sp.set('q', query.trim());
    const qs = sp.toString();
    history.replaceState({}, '', `/journal${qs ? `?${qs}` : ''}`);
  };

  const paint = () => {
    const q = query.trim().toLowerCase();
    const filtered = state.posts.filter((p) => {
      if (activeTag && !(p.tags || []).includes(activeTag)) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.excerpt || ''} ${(p.tags || []).join(' ')} ${p.plainText || ''}`.toLowerCase();
      return hay.includes(q);
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div class="lp-empty lp-journal-empty">
        ${icon('search')}
        <span class="lp-empty-title">${pair('noPostsTitle')}</span>
        <p class="lp-empty-text">${esc(tr('noPostsText'))}</p>
        <p style="margin:16px 0 0"><button type="button" class="lp-btn" id="lpClearJournalFilter">${icon('refresh')} ${pair('clearFilters')}</button></p>
      </div>`;
      document.getElementById('lpClearJournalFilter')?.addEventListener('click', () => {
        activeTag = '';
        query = '';
        input.value = '';
        filters?.querySelectorAll('.lp-chip').forEach((c) => c.classList.toggle('active', !c.dataset.tag));
        syncUrl();
        paint();
      });
    } else {
      listEl.innerHTML = cfg.style === 'cards'
        ? journalCardsHTML(filtered)
        : xsheetHTML(filtered, { showCovers: Boolean(cfg.showCovers), seqOffset: 0 });
    }
    syncUrl();
    runReveal();
  };

  filters?.addEventListener('click', (e) => {
    const chip = e.target.closest('.lp-chip');
    if (!chip) return;
    activeTag = chip.dataset.tag || '';
    filters.querySelectorAll('.lp-chip').forEach((c) => c.classList.toggle('active', c === chip));
    paint();
  });
  input.addEventListener('input', debounce(() => {
    query = input.value;
    paint();
  }, 170));

  paint();
}

/* ==========================================================================
   文章页
   ========================================================================== */

async function renderArticle(slug, seq) {
  viewEl.innerHTML = loadingViewHTML(layout().loading || {}, tr('loadingArticle'));
  let post;
  try {
    post = await api(`/api/public/posts/${encodeURIComponent(slug)}.json`);
  } catch (err) {
    if (seq !== routeSeq) return;
    if (err.status === 404) renderNotFound(tr('notFoundText'));
    else {
      viewEl.innerHTML = `<div class="lp-container"><div class="lp-empty" style="margin-top:60px"><span class="lp-empty-title">${pair('articleErrorTitle')}</span><p class="lp-empty-text">${esc(err.message)}</p><p style="margin:16px 0 0"><button type="button" class="lp-btn" id="lpRetryArticle">${icon('refresh')} ${pair('retry')}</button></p></div></div>`;
      document.getElementById('lpRetryArticle')?.addEventListener('click', () => onRoute());
    }
    return;
  }
  if (seq !== routeSeq) return;

  const site = state.site;
  const cfg = layout().article || {};
  setMeta(`${post.title} · ${siteName()}`, post.excerpt);

  const idx = state.posts.findIndex((p) => p.slug === post.slug);
  const newer = idx > 0 ? state.posts[idx - 1] : null;
  const older = idx >= 0 && idx < state.posts.length - 1 ? state.posts[idx + 1] : null;
  const d = dateParts(post.publishedAt);
  const tags = post.tags || [];

  viewEl.innerHTML = `
    <article class="lp-article${cfg.width === 'wide' ? ' is-wide' : ''}" id="lpArticleRoot">
      <header class="lp-article-head lp-container">
        <a class="lp-kicker lp-article-back" href="/journal" data-link>${icon('arrow-left')} ${pair('articleBack')}</a>
        <h1 class="lp-article-title">${esc(post.title)}</h1>
        <div class="lp-article-index">
          <span>${esc(tr('articleNote'))} ${pad2(Math.max(0, idx) + 1)}</span>
          <span>${ymd(post.publishedAt)}</span>
          <span>${post.readingTime || 1} ${esc(tr('minRead'))}</span>
          <span>${esc(site.ownerName || siteName())}</span>
        </div>
      </header>
      ${cfg.showCover !== false && post.cover ? `
        <figure class="lp-article-cover" data-reveal>
          <div class="lp-article-cover-frame">
            <img src="${esc(post.cover)}" alt="${esc(post.coverAlt || post.title)}">
            <span class="lp-plate-no">${esc(tr('articleCover'))} 01</span>
          </div>
        </figure>` : ''}
      <div class="lp-article-body">
        <div class="lp-prose">${post.contentHtml || '<p>(This note has no body yet.)</p>'}</div>
        <footer class="lp-article-foot">
          ${cfg.showTags !== false && tags.length ? `
            <div class="lp-article-tags">
              <div class="lp-article-tags-head">
                <span class="lp-kicker">${pair('articleTags')}</span>
                <span class="lp-hint">${esc(tr('articleTagsHint'))}</span>
              </div>
              <div class="lp-tag-cloud">
                ${tags.map((t) => `<a class="lp-tag" href="/journal?tag=${encodeURIComponent(t)}" data-link>#${esc(t)}</a>`).join('')}
              </div>
            </div>` : ''}
          <div class="lp-article-footrow">
            <button type="button" class="lp-copy-btn" id="lpCopyLink">${icon('link')} ${pair('copyLink')}</button>
            <a class="lp-textlink" href="/journal" data-link>${icon('arrow-left')} ${pair('backJournal')}</a>
          </div>
          ${cfg.showNeighbors !== false && (newer || older) ? `
            <nav class="lp-article-nav">
              ${newer ? `<a href="/journal/${encodeURIComponent(newer.slug)}" data-link><span class="lp-art-nav-dir">${icon('arrow-left')} ${pair('prevPost')}</span><strong class="lp-art-nav-title">${esc(newer.title)}</strong></a>` : '<span class="lp-nav-placeholder"></span>'}
              ${older ? `<a class="next" href="/journal/${encodeURIComponent(older.slug)}" data-link><span class="lp-art-nav-dir">${pair('nextPost')} ${icon('arrow-right')}</span><strong class="lp-art-nav-title">${esc(older.title)}</strong></a>` : '<span class="lp-nav-placeholder"></span>'}
            </nav>` : ''}
        </footer>
      </div>
    </article>`;

  if (cfg.showProgress !== false) {
    const progress = document.createElement('div');
    progress.className = 'lp-progress';
    progress.innerHTML = '<span></span>';
    document.body.appendChild(progress);
    const bar = progress.firstElementChild;
    const articleRoot = document.getElementById('lpArticleRoot');
    let ticking = false;
    const updateBar = () => {
      ticking = false;
      const rect = articleRoot.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      const ratio = total > 0 ? scrolled / total : 1;
      bar.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateBar);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      progress.remove();
    });
    requestAnimationFrame(updateBar);
  }

  document.getElementById('lpCopyLink')?.addEventListener('click', async () => {
    const ok = await copyText(location.href);
    toast(ok ? tr('copied') : tr('copyFailed'), ok ? 'ok' : 'error');
  });
}

/* ==========================================================================
   关于页
   ========================================================================== */

function stripAboutMediaHTML(html) {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(String(html), 'text/html');
    doc.querySelectorAll('img, picture, source, video, audio, iframe, object, embed, svg, canvas').forEach((el) => el.remove());
    [...doc.body.querySelectorAll('a, p, figure')].forEach((el) => {
      if (!el.textContent.trim() && !el.querySelector('br, hr')) el.remove();
    });
    return doc.body.innerHTML;
  } catch {
    return '';
  }
}

function renderAbout() {
  const site = state.site;
  const cfg = layout().about || {};
  const skills = site.aboutSkills || [];
  const socials = (site.socials || []).filter((s) => s && s.label && s.url);
  const body = stripAboutMediaHTML(site.aboutHtml || '');
  const localTitle = pageLocalTitle('about');
  const intro = site.aboutIntro || '';
  const showSkills = cfg.showSkills !== false && skills.length > 0;
  const showSocials = cfg.showSocials !== false && socials.length > 0;
  const showContact = Boolean(site.contactEmail);

  viewEl.innerHTML = `
    <div class="lp-page lp-about-essay-page">
      <header class="lp-container lp-about-texthead" data-reveal>
        <p class="lp-kicker">${esc(site.aboutEyebrow || 'ABOUT THE ANIMATOR')}</p>
        <h1 class="lp-about-heading">${pageTitleHTML('about')}</h1>
        ${localTitle ? `<p class="lp-about-heading-local">${esc(localTitle)}</p>` : ''}
        ${intro ? `<p class="lp-about-heading-intro">${esc(intro)}</p>` : ''}
      </header>
      <section class="lp-container">
        <article class="lp-about-essay" data-reveal>
          ${body ? `<div class="lp-about-prose">${body}</div>` : ''}
          ${showSkills || showSocials || showContact ? `
            <div class="lp-about-foot" id="contact">
              ${showSkills ? `<p class="lp-about-footline"><span class="lp-kicker">${pair('skillsLabel')}</span> ${skills.map((s) => `<span>${esc(s)}</span>`).join('<i>·</i>')}</p>` : ''}
              ${showSocials ? `<p class="lp-about-footline lp-about-socialline"><span class="lp-kicker">${pair('socialLabel')}</span> ${socials.map((s) => `<a href="${esc(s.url)}" ${externalAttrs(s.url)}>${esc(s.label)} ↗</a>`).join('<i>·</i>')}</p>` : ''}
              ${showContact ? `<p class="lp-about-footline lp-about-contactline"><span class="lp-kicker">${pair('contactLabel')}</span> <a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a></p>` : ''}
            </div>` : ''}
        </article>
      </section>
    </div>`;
}

/* ==========================================================================
   404
   ========================================================================== */

function renderNotFound(message) {
  setMeta(`404 · ${siteName()}`);
  viewEl.innerHTML = `
    <div class="lp-container">
      <div class="lp-not-found">
        <div class="lp-404">404</div>
        <h1 class="lp-not-found-title">${pair('notFoundTitle')}</h1>
        <p class="lp-not-found-text">${esc(message || tr('notFoundText'))}</p>
        <div class="lp-not-found-actions">
          <a class="lp-btn" href="/" data-link>${pair('backHome')} ${icon('arrow-right')}</a>
          <a class="lp-textlink" href="/journal" data-link>${pair('browseJournal')} ${icon('arrow-up-right')}</a>
        </div>
      </div>
    </div>`;
}
