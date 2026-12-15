# Numbot AI 产品中心

[产品中心](https://b8vipvip.github.io/numbot/products/) 支持按用途、使用人群和产品形态查找工具，按名称排序，隐藏 Fork，收藏或对比项目。

![Numbot 登上山顶](public/products/assets/expedition.webp)

## 本地预览

使用 Node.js 24 在仓库根目录运行 `npm start`，访问 [本地产品中心](http://127.0.0.1:3000/products/)。按 Ctrl + K 或 ⌘ + K 可进入搜索。官网和产品中心共用 [构建流程](README.md#github-pages-静态官网)。静态文件清单由 `src/assets.js` 维护。

## 浏览、收藏和对比

- 使用空格组合关键词，例如 `千牛 Windows`。筛选和排序保存在地址栏中，刷新后保留。复制筛选链接时会包含当前搜索词。
- 从产品卡片或详情页点书签收藏。收藏只保存在当前浏览器，不会写入分享链接。在禁用本地存储的环境中，刷新后收藏会丢失。
- 勾选两到三个项目进行对比。切换分类不会清除已选项。对比链接只包含所选公开项目名称。
- 详情页和对比页支持浏览器前进、后退和 Escape 关闭。分享时保留网站本身的访问限制。

在 `/products/` 后加上 `#products`、`#product/qnbot` 或 `#compare?p=qnbot&p=koshop` 即可进入对应界面。

## 产品目录

目录是人工整理的公开项目快照。网站运行时不请求 GitHub API。当前快照收录 85 个公开仓库，其中 33 个为 Fork。产品介绍、适用人群、形态、类型和精选功能维护在 `public/products/catalog.js`。官网精选项位于 `public/index.html`，热门入口、指南链接和场景示例维护在 `public/products/app.js`，分类、搜索同义词和链接解析维护在 `public/products/directory.js`。

新增、改名或更改仓库可见性后，先更新目录，再核对精选和推荐项。只收录公开仓库，不在仓库中存储凭据、私有项目名称或内部地址。Fork 保留来源标记，具体使用条件见对应项目的许可。

## 检查

使用 Node.js 24。

```sh
npm run check
npm run build:pages
node tests/public-repos.mjs
```

最后一条命令匿名分页读取 GitHub 的公开仓库列表，校验名称、数量与 Fork 状态。也可传入由公开元数据组成的本地 JSON 数组路径以离线核对，此文件不用提交。检查程序不会修改目录或发布网站。
