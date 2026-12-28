// 入口（GitHub Pages 静态版）：只有公开站点，没有管理后台。

const app = document.getElementById('app');

(async () => {
  try {
    const { initPublic } = await import('./public.js');
    await initPublic(app);
  } catch (err) {
    console.error(err);
    app.innerHTML = `
      <div class="boot-screen">
        <div class="boot-mark">呀</div>
        <p>页面加载出错了，请刷新重试</p>
        <button class="btn btn-ink" type="button" id="bootRetry">重新加载</button>
      </div>`;
    const btn = document.getElementById('bootRetry');
    if (btn) btn.addEventListener('click', () => location.reload());
  }
})();
