# numbot

numbot 中文产品官网。首页展示 chat2api、qnbot、GPTWork 和 koshop，产品中心支持按用途、使用人群和产品形态查找工具，按名称排序，隐藏 Fork，收藏或对比项目。

![numbot 登上山顶](assets/expedition.webp)

## 本地预览

直接打开 `index.html`，或在本目录运行 `python3 -m http.server 8080`，访问 [本地首页](http://localhost:8080/)。站点只使用本地静态资源，无需安装依赖或提供密钥。按 Ctrl + K 或 ⌘ + K 可进入搜索。

静态部署时将 `index.html`、`style.css`、`app.js`、`directory.js`、`catalog.js` 和 `assets/` 放在同一级目录。所有资源都使用相对路径，支持子目录部署。

## 浏览、收藏和对比

- 使用空格组合关键词，例如 `千牛 Windows`。筛选和排序保存在地址栏中，刷新后保留。复制筛选链接时会包含当前搜索词。
- 从产品卡片或详情页点书签收藏。收藏只保存在当前浏览器，不会写入分享链接。在禁用本地存储的环境中，刷新后收藏会丢失。
- 勾选两到三个项目进行对比。切换分类不会清除已选项。对比链接只包含所选公开项目名称。
- 详情页和对比页支持浏览器前进、后退和 Escape 关闭。分享时保留网站本身的访问限制。

在已部署的站点地址后加上 `#products`、`#product/qnbot` 或 `#compare?p=qnbot&p=koshop` 即可进入对应界面。

## 产品目录

目录是人工整理的公开项目快照。网站运行时不请求 GitHub API。当前快照收录 84 个公开仓库，其中 33 个为 Fork。产品介绍、适用人群、形态、类型和精选功能维护在 `catalog.js`。首页精选项、指南链接和场景示例维护在 `app.js`，分类、搜索同义词和链接解析维护在 `directory.js`。

新增、改名或更改仓库可见性后，先更新目录，再核对精选和推荐项。只收录公开仓库，不在仓库中存储凭据、私有项目名称或内部地址。Fork 保留来源标记，具体使用条件见对应项目的许可。

## 检查

使用 Node.js 22 或更高版本。

```sh
node --check app.js
node --check directory.js
node --test tests/*.test.mjs
node tests/public-repos.mjs
```

最后一条命令匿名分页读取 GitHub 的公开仓库列表，校验名称、数量与 Fork 状态。也可传入由公开元数据组成的本地 JSON 数组路径以离线核对，此文件不用提交。检查程序不会修改目录或发布网站。
