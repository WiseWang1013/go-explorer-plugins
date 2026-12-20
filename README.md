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
| `tools/pack.js` | 打包工具：`node tools/pack.js` 生成 zip 并更新清单；`--check` 校验清单 |

## 当前插件

| ID | 名称 | 说明 |
|---|---|---|
| `copy-link-md` | 复制为 Markdown 链接 | 工具栏按钮：复制当前页 `[标题](链接)`，支持 Markdown / 纯文本 / HTML |
| `page-dark` | 网页深色模式 | 工具栏按钮：网页反色深色模式，可调强度、保护图片视频原色 |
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

详细字段、API（工具栏 / 标签页 / 剪贴板 / 通知 / 页面样式 / 设置）与提交流程见 [`docs/PLUGIN-SPEC.md`](docs/PLUGIN-SPEC.md)。

## 下载源地址

| 下载源 | 基础地址 |
|---|---|
| Gitee（推荐，国内直连） | `https://gitee.com/WiseWang1013/go-explorer-plugins/raw/main` |
| GitHub | `https://cdn.jsdelivr.net/gh/WiseWang1013/go-explorer-plugins@main`（CDN 镜像，国内可直连；原始地址 `https://raw.githubusercontent.com/WiseWang1013/go-explorer-plugins/main`） |

两个仓库内容保持同步；`registry.json` 里的 `file` 均为相对仓库根目录的路径。
