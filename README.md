# Go Explorer 官方插件仓库

Go Explorer 浏览器的插件集合与插件商店数据源（**Gitee 与 GitHub 双镜像**）：

- Gitee：<https://gitee.com/WiseWang1013/go-explorer-plugins>
- GitHub：<https://github.com/WiseWang1013/go-explorer-plugins>

浏览器里：**设置 → 插件** 打开插件商店，可自选下载源（自动 / Gitee / GitHub），搜索并一键安装；已安装插件的设置项会自动出现在同一页面下方。

## 仓库内容

| 路径 | 说明 |
|---|---|
| `registry.json` | 插件商店清单：`id / name / version / description / tags / file / size / sha256` 等，浏览器按它搜索与下载 |
| `dist/<id>-<version>.zip` | 打包好的插件（根目录为 `plugin.json` + `main.js` + 资源） |
| `plugins/<id>/` | 插件源码目录（可直接修改，用工具重新打包） |
| `schema/plugin.schema.json` | `plugin.json` 的 JSON Schema |
| `docs/PLUGIN-SPEC.md` | **插件开发规范（框架契约）** —— 之后所有插件都必须按它来写 |
| `docs/PLUGIN-GUIDE.md` | **插件开发指南** —— 插件功能、运行原理、包格式、API、制作与发布全流程 |
| `tools/pack.js` | 打包工具：`node tools/pack.js` 生成 zip 并更新清单；`--check` 校验清单 |

## 当前插件

| ID | 名称 | 说明 |
|---|---|---|
| `copy-link-md` | 复制为 Markdown 链接 | 工具栏按钮：复制当前页 `[标题](链接)`，支持 Markdown / 纯文本 / HTML |
| `page-dark` | 网页深色模式 | 工具栏按钮：网页反色深色模式，可调强度、保护图片视频原色 |
| `view-html` | HTML 文件查看器 | 打开本地 HTML：预览 / 源码切换、脚本开关、复制源码 |
| `view-pdf` | PDF 阅读器 | 使用内置 PDF 引擎阅读本地 PDF（翻页、缩放、搜索） |
| `view-svg` | SVG 矢量图查看器 | 棋盘格预览，适应窗口 / 100% / 缩放，可看源码 |
| `view-image` | 图片查看器 | PNG / JPG / GIF / WebP / BMP / ICO / AVIF，缩放与尺寸信息 |
| `view-markdown` | Markdown 阅读器 | 轻量渲染标题、列表、代码块、表格、链接，可切源码 |
| `view-json` | JSON 查看器 | 格式化 / 单行切换、语法高亮、解析错误提示 |
| `view-text` | 文本 / 代码查看器 | 行号、自动换行、字号调节、复制 |
| `view-media` | 音视频播放器 | 本地音频 / 视频播放，支持循环与时长显示 |
| `template` | 插件模板 | 新建插件时复制的骨架（不进入商店清单） |

## 快速编写一个插件

```bash
cp -r plugins/template plugins/my-plugin
# 编辑 plugins/my-plugin/plugin.json：id 必须等于目录名 my-plugin，并改 name / version / settings
# 编辑 plugins/my-plugin/main.js：
#   api.toolbar.addButton({ id:'hello', title:'…', icon:'<svg …>', onClick: async () => { … } })
node tools/pack.js          # 打包到 dist/ 并更新 registry.json
node tools/pack.js --check  # 校验
git add -A && git commit -m "plugin: my-plugin v1.0.0" && git push origin main && git push gitee main
```

详细字段、API（工具栏 / 标签页 / 剪贴板 / 通知 / 页面样式 / 设置 / 查看器 `api.viewer`）与提交流程见 [`docs/PLUGIN-SPEC.md`](docs/PLUGIN-SPEC.md)；面向使用与开发的完整介绍见 [`docs/PLUGIN-GUIDE.md`](docs/PLUGIN-GUIDE.md)。

## 下载源地址

| 下载源 | 基础地址 |
|---|---|
| Gitee（推荐，国内直连） | `https://gitee.com/WiseWang1013/go-explorer-plugins/raw/main` |
| GitHub | `https://cdn.jsdelivr.net/gh/WiseWang1013/go-explorer-plugins@main`（CDN 镜像，国内可直连；原始地址 `https://raw.githubusercontent.com/WiseWang1013/go-explorer-plugins/main`） |

两个仓库内容保持同步；`registry.json` 里的 `file` 均为相对仓库根目录的路径。
