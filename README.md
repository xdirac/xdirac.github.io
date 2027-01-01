# Xie Baokun’s Blog

[阅读博客](https://xdirac.github.io/) · [上传文章](https://github.com/xdirac/xdirac.github.io/upload/main/posts) · [在线写作](https://github.com/xdirac/xdirac.github.io/new/main/posts) · [查看发布进度](https://github.com/xdirac/xdirac.github.io/actions)

## 发布文章

1. 把文章保存为 UTF-8 编码的 Markdown 文件，例如 `第一次散步.md`。
2. 点上面的「上传文章」，拖进文件，点 **Commit changes** 提交到 `main`。也可以用「在线写作」，文件名要带 `.md`。
3. 等待 GitHub Actions 发布成功。文章会自动出现在首页、归档、搜索和 RSS。

仓库是公开的，上传的文件和历史版本都能被看到。草稿先留在本地。正文可以直接这样写：

```md
# 第一次散步

今天走到湖边。
```

标题默认取开头的一级标题或文件名，日期默认按首次提交的北京时间计算，分类默认为「随笔」。想自己指定时，在正文前加上以下几行。

```yaml
---
title: 第一次散步
date: 2027-01-01
category: 物理
---
```

- 分类列表由 `site.json` 的 `categories` 决定，当前是「随笔」和「物理」。文章里写 `category: 物理` 就归到物理，写其他分类也会自动出现在筛选中。
- 图片可以和文章一起上传到 `posts`，写成 `![湖边](lake.jpg)`。也可以拖入整个 `images` 文件夹，写成 `![湖边](images/lake.jpg)`。路径大小写要一致，不要用电脑上的绝对路径。
- 行内公式用 `$x^2$`，独立公式用两行 `$$` 包围。代码块在三个反引号后写语言名，例如 `python`。
- [管理文章](https://github.com/xdirac/xdirac.github.io/tree/main/posts)时，直接编辑或删除对应的 Markdown 文件并提交即可。改文件名也会改变网址。
- 修改 `site.json` 调整站名、副标题和分类列表（`categories`，例如 `["随笔", "物理"]`），`about.md` 是关于页。站点插画由 `landscape.mjs` 生成。
- 首页、归档和 RSS 只读取 `posts` 顶层非点号、非下划线开头的 Markdown 文件；贴在文章下面的子文件写法见下。图片支持 PNG、JPEG、WebP、GIF、AVIF 和 SVG。请仅上传可信图片。
- 子文件：在 `posts` 下建一个与父文章同名的文件夹，例如 `posts/理论物理沉思录/理论力学.md`。子文件会按 `order` 从小到大排列在父文章末尾，并生成 `posts/理论物理沉思录/理论力学.html`；可以用 `summary` 写一句简介。子文件不单独出现在首页、归档和 RSS，但会被搜索到。例如：

  ```yaml
  ---
  title: 理论力学
  order: 1
  summary: 从牛顿定律到最小作用量原理。
  ---
  ```

## 本地预览

使用 Node.js 20.16 或更新版本。在项目目录运行 `npm ci --ignore-scripts`，再运行 `npm run preview`，打开 http://127.0.0.1:4173/ 。修改后运行 `npm run build` 并刷新，或在 Windows 双击「预览博客.cmd」直接打开生成的网页。生成目录 `dist` 会重新创建，请勿直接在其中写文章。

通过 GitHub 网页上传后，先运行 `git pull --ff-only` 同步本地仓库。如果选择在本地写作，修改本身不会自动上传，需要提交并推送到 `main`。
