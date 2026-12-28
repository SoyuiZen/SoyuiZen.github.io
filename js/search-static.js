// 由 build-pages.mjs 生成：GitHub Pages 没有 Node 后端，站内搜索改在浏览器里完成。
// 索引文件：/api/public/search-index.json（构建时预生成）

let indexPromise = null;

function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch('/api/public/search-index.json', { headers: { Accept: 'application/json' } }).then((res) => {
      if (!res.ok) throw new Error('搜索索引加载失败（' + res.status + '）');
      return res.json();
    });
  }
  return indexPromise;
}

function makeSearchSnippet(text, tokens, length = 96) {
  const source = String(text || '').replace(/\s+/g, ' ').trim();
  if (!source) return '';
  const lower = source.toLowerCase();
  let index = -1;
  for (const token of tokens) {
    const at = lower.indexOf(token);
    if (at !== -1 && (index === -1 || at < index)) index = at;
  }
  if (index === -1) index = 0;
  const start = Math.max(0, index - 34);
  let snippet = source.slice(start, start + length);
  if (start > 0) snippet = '…' + snippet;
  if (start + length < source.length) snippet += '…';
  return snippet;
}

export async function staticSearch(rawQuery) {
  const rawQ = String(rawQuery || '').slice(0, 80).trim();
  if (!rawQ) return { query: '', posts: [], works: [] };
  const index = await loadIndex();
  const tokens = [...new Set(rawQ.toLowerCase().split(/\s+/).filter(Boolean))].slice(0, 6);

  const postHits = (index.posts || [])
    .map((post) => {
      const haystack = (post.title + '\n' + post.excerpt + '\n' + (post.tags || []).join(' ') + '\n' + post.plain).toLowerCase();
      if (!tokens.every((t) => haystack.includes(t))) return null;
      let score = 0;
      for (const t of tokens) {
        if (post.title.toLowerCase().includes(t)) score += 10;
        if ((post.tags || []).some((tag) => String(tag).toLowerCase().includes(t))) score += 5;
        if (String(post.excerpt || '').toLowerCase().includes(t)) score += 3;
      }
      return {
        type: 'post',
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        snippet: makeSearchSnippet(post.plain, tokens),
        tags: post.tags || [],
        publishedAt: post.publishedAt,
        readingTime: post.readingTime,
        score
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 10)
    .map(({ score, ...rest }) => rest);

  const workHits = (index.works || [])
    .map((item) => {
      const haystack = (item.title + '\n' + (item.description || '') + '\n' + (item.categoryName || '') + '\n' + (item.tags || []).join(' ')).toLowerCase();
      if (!tokens.every((t) => haystack.includes(t))) return null;
      let score = 0;
      for (const t of tokens) {
        if (String(item.title).toLowerCase().includes(t)) score += 10;
        if ((item.tags || []).some((tag) => String(tag).toLowerCase().includes(t))) score += 5;
        if (String(item.description || '').toLowerCase().includes(t)) score += 3;
      }
      return {
        type: 'work',
        id: item.id,
        title: item.title,
        description: item.description || '',
        media: item.media,
        poster: item.poster || '',
        mediaType: item.mediaType,
        category: item.category || '',
        categoryName: item.categoryName || '',
        snippet: makeSearchSnippet(item.description || '', tokens),
        tags: item.tags || [],
        score
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ score, ...rest }) => rest);

  return { query: rawQ, posts: postHits, works: workHits };
}
