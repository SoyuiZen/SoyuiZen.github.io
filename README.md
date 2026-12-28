# 隙 · SEKI — GitHub Pages 静态站

这是个人动画博客「隙 / SEKI」的静态发布版本，由原始 Node.js 站点离线生成。

- 线上地址：https://soyuizen.github.io/
- 页面为纯静态文件（HTML / CSS / JS / JSON），可直接由 GitHub Pages 托管。
- 站内搜索使用构建时生成的 `api/public/search-index.json` 在浏览器本地完成。

## 不包含的内容

本仓库**不包含**管理后台、服务端代码、管理员账号（`auth.json`）或会话密钥（`.session_secret`），也不会包含 `server.mjs`、`runtime/`、`preview/` 等文件。

因此：登录、在线编辑文章、上传图片/字体等后台功能在此静态站上不可用；这些操作请在本地原始站点完成后，重新生成静态站并更新本仓库。

## 路由说明

- `works/` `journal/` `about/` `journal/<slug>/` 下各有一份 `index.html`，用于直接打开深层链接。
- `404.html` 是 GitHub Pages 的 SPA 回退页，未知路径会显示站内「未找到」页面。
- `.nojekyll` 用来关闭 Jekyll 处理，原样发布所有文件。
