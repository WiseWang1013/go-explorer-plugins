# Go Explorer 插件开发指南

> 面向插件使用者与开发者的完整说明：插件能做什么、整体如何工作、插件包格式、运行时 API、从零制作到发布的完整流程。
> 配套文档：[开发规范（契约）PLUGIN-SPEC.md](PLUGIN-SPEC.md) · [JSON Schema](../schema/plugin.schema.json) · [插件仓库 README](../README.md)

---

## 一、插件是什么

Go Explorer 的插件是**以「内嵌」方式接入浏览器**的小功能包：不依赖外部程序，不需要重启，安装后在当前窗口立即生效，卸载后不留痕迹。

一个插件由两样东西组成：

- **`plugin.json`**：清单（叫什么、版本、图标、需要哪些能力、有哪些设置项）；
- **`main.js`**：入口脚本，在浏览器的界面渲染进程中执行，通过受限的 `api` 对象使用浏览器提供的能力。

### 插件可以做什么

| 能力 | 对应用法 | 实际例子 |
|---|---|---|
| 工具栏按钮 | `api.toolbar.addButton(...)` | 一键复制当前页为 Markdown 链接、切换网页深色模式、打开本地文件查看器 |
| 查看器（覆盖层） | `api.viewer.open(...)` + `api.viewer.pickFile(...)` | HTML / PDF / SVG / 图片 / Markdown / JSON / 文本 / 音视频 查看器 |
| 标签页 | `api.tabs.getActive / list / create` | 读取当前网址标题、在新标签页打开页面 |
| 剪贴板 | `api.clipboard.write / read` | 复制源码、复制链接、读取剪贴板 |
| 底部轻提示 | `api.notify(text)` | 操作完成后的 Toast 提示 |
| 网页样式 | `api.styles.setPageCSS(css)` | 网页深色模式、护眼配色、隐藏干扰元素 |
| 插件设置 | `api.settings.get / set / onChange` | 在「设置 → 插件」自动生成表单，改完立即生效 |

> 插件之间彼此独立；插件设置保存在 `<浏览器数据目录>/plugins-state.json`，启用状态与安装目录也在其中管理。

---

## 二、插件体系如何工作

### 1. 双仓库数据源

插件统一发布在 GitHub 与 Gitee 两个公开镜像仓库：

- Gitee：<https://gitee.com/WiseWang1013/go-explorer-plugins>
- GitHub：<https://github.com/WiseWang1013/go-explorer-plugins>

仓库根目录的 `registry.json` 是**插件商店清单**，浏览器在「设置 → 插件」里按当前下载源依次拉取：

| 下载源 | 实际请求地址（按顺序尝试） |
|---|---|
| Gitee（自动模式优先） | `https://gitee.com/WiseWang1013/go-explorer-plugins/raw/main/registry.json` |
| GitHub | `https://cdn.jsdelivr.net/gh/WiseWang1013/go-explorer-plugins@main/registry.json` → `https://raw.githubusercontent.com/.../main/registry.json` → `https://github.com/.../raw/main/registry.json` |

清单缓存 60 秒，商店里点「刷新」即可重新拉取。

### 2. 安装流程

1. 商店拉取 `registry.json`，按关键词与标签过滤后展示卡片（图标、名称、版本、描述、安装状态）；
2. 点击安装 → 从对应仓库下载 `dist/<id>-<version>.zip`；
3. 校验 zip 大小与 **SHA-256**（与 `registry.json` 一致）；
4. 安全解压到 `<userData>/plugins/<id>/`（拒绝路径穿越、绝对路径、盘符、Windows 保留名；文件数 ≤ 400、单文件 ≤ 16MB、解压总量 ≤ 64MB）；
5. 校验 `plugin.json` 并登记状态，插件立即执行 `main.js`，工具栏按钮出现；
6. 可在「设置 → 插件 → 已安装插件」里启用 / 停用 / 卸载，并编辑该插件的设置项。

> 打包版的数据目录是安装目录下的 `data/`（便携化），因此插件也安装在 `data/plugins/`，不会写到系统盘用户目录。

### 3. 运行时模型

- 插件入口 `main.js` 以函数体形式执行在浏览器**界面渲染进程**中：`new Function('api', code)`，参数 `api` 是当前插件专属的受限接口。
- 一个插件可注册多个工具栏按钮（`id` 在插件内唯一）。
- 插件代码与浏览器界面共享窗口，但**禁止**读取 Cookie、密码、浏览记录，禁止加载远程脚本、修改浏览器程序文件、劫持下载或搜索引擎。
- 兼容性：入口脚本只能使用 **ECMAScript 2017 及以下**语法（需兼容 Electron 45 / Chromium 142 以及 Electron 22 / Chromium 108 的轻量版与 Win7 兼容版；不要使用 `?.`、`??`、`Array.prototype.at`、`structuredClone` 等新语法/API）。

---

## 三、插件包格式

### 1. 仓库目录结构

```
go-explorer-plugins/
├─ registry.json                 # 商店清单（由打包工具生成，勿手改 size / sha256）
├─ schema/plugin.schema.json     # plugin.json 的 JSON Schema
├─ docs/
│  ├─ PLUGIN-SPEC.md             # 开发规范（框架契约）
│  └─ PLUGIN-GUIDE.md            # 本文档
├─ tools/pack.js                 # 零依赖打包工具
├─ plugins/
│  ├─ <plugin-id>/               # 一个目录 = 一个插件（目录名 == id）
│  │  ├─ plugin.json             # 清单（必需）
│  │  ├─ main.js                 # 入口脚本（必需，可用 main 字段改名）
│  │  └─ …                       # 其它资源（可选）
│  └─ template/                  # 模板目录（不进商店清单）
└─ dist/
   └─ <plugin-id>-<version>.zip  # 可直接下载的插件包
```

### 2. zip 包内容

- 扩展名 `.zip`，**根目录直接放** `plugin.json`、`main.js` 与资源，不要再套一层文件夹；
- 支持 Store 与 Deflate 压缩，文件名 UTF-8；
- 文件数 ≤ 400，单文件 ≤ 16MB，解压总量 ≤ 64MB；
- 打包工具使用固定时间戳，内容不变时 SHA-256 不变，便于增量发布。

### 3. `plugin.json` 字段

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 唯一 ID，`^[a-z0-9][a-z0-9._-]{1,47}$`，必须与插件目录名一致；发布后不可更改 |
| `name` / `nameEn` | 是 | 中文 / 英文名称（≤ 60 字） |
| `version` | 是 | 语义化版本 `x.y.z`；**改代码必须升版本号** |
| `description` / `descriptionEn` | 推荐 | 商店卡片描述（≤ 240 字） |
| `author` | 推荐 | 作者名 |
| `homepage` | 否 | 项目主页 |
| `tags` | 否 | 最多 8 个标签（每项 ≤ 20 字），用于商店搜索 |
| `minAppVersion` | 否 | 最低浏览器版本；使用 `api.viewer` 的插件写 `1.0.0-beta.2` |
| `main` | 否 | 入口脚本，默认 `main.js` |
| `icon` | 否 | 内联 SVG（`viewBox="0 0 24 24"`、描边风格、`currentColor`，≤ 4000 字符）；不写则使用 Go Explorer 默认Ge标志 |
| `permissions` | 否 | 能力声明数组：`toolbar`、`tabs`、`clipboard`、`page-style`、`notifications`、`settings`、`viewer` |
| `settings` | 否 | 设置项数组，浏览器会自动在设置页生成表单 |

**设置项（`settings[]`）字段**：

| 字段 | 说明 |
|---|---|
| `key` | 必填，`^[a-zA-Z0-9_.-]{1,40}$` |
| `type` | `text` / `textarea` / `number` / `boolean` / `select` |
| `label` / `labelEn` | 显示名称（≤ 60 字） |
| `default` | 默认值 |
| `hint` / `hintEn` | 说明文字（≤ 160 字） |
| `min` / `max` | `number` 类型的范围 |
| `options` | `select` 选项：字符串数组或 `{ value, label, labelEn }` 数组 |

最小可用清单：

```json
{
  "id": "my-plugin",
  "name": "我的插件",
  "nameEn": "My plugin",
  "version": "1.0.0",
  "description": "一句话说明这个插件做什么。",
  "author": "your-name",
  "tags": ["工具"],
  "minAppVersion": "1.0.0",
  "main": "main.js",
  "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"><circle cx=\"12\" cy=\"12\" r=\"8\"/></svg>",
  "permissions": ["toolbar", "notifications"],
  "settings": []
}
```

### 4. `registry.json`

由 `node tools/pack.js` 自动生成，每个插件一条：

```json
{
  "id": "view-json",
  "name": "JSON 查看器",
  "version": "1.0.0",
  "description": "…",
  "tags": ["查看器", "json", "开发"],
  "icon": "<svg …>",
  "file": "dist/view-json-1.0.0.zip",
  "size": 2310,
  "sha256": "…",
  "minAppVersion": "1.0.0-beta.2"
}
```

---

## 四、运行时 API 参考

入口脚本顶层可直接使用全局 `api` 对象（建议用 IIFE 包裹，避免多个插件全局变量冲突）：

```js
(function () {
  api.toolbar.addButton({
    id: 'hello',
    title: '打个招呼',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/></svg>',
    onClick: async function () {
      var tab = await api.tabs.getActive();
      api.notify('你好：' + (tab ? tab.title : ''));
    },
  });
})();
```

### 1. `api.plugin`

```js
api.plugin // { id, version, name, manifest }
```

### 2. `api.toolbar.addButton(opts)`

在工具栏（下载按钮左侧）添加一个图标按钮。

| 参数 | 说明 |
|---|---|
| `id` | 按钮 ID（插件内唯一） |
| `title` | 悬停提示 |
| `icon` | 内联 SVG 字符串 |
| `onClick` | 点击回调，可 `async`；抛出的异常会被捕获并以 Toast 提示 |

返回句柄：`{ remove(), setTitle(text), setActive(bool) }`。

### 3. `api.tabs`

```js
await api.tabs.getActive() // { id, title, url } | null
await api.tabs.list()      // [{ id, title, url }]
api.tabs.create(url)       // 新标签页打开（不传则打开新标签页）
```

### 4. `api.clipboard`

```js
api.clipboard.write(text)          // 写入剪贴板
await api.clipboard.read()         // 读取剪贴板文本
```

### 5. `api.notify(text)`

在浏览器底部显示轻提示（Toast）。

### 6. `api.styles.setPageCSS(css)`

向所有网页标签注入 CSS（通过 `webContents.insertCSS`），传空字符串清除；网页跳转后自动重新注入。不作用于新标签页与设置页。

### 7. `api.settings`

```js
var s = await api.settings.get();           // 当前插件全部设置值
await api.settings.set({ allowScripts: true }); // 合并写入，会触发 onChange
var off = api.settings.onChange(function (settings, key, value) { /* 设置变化 */ });
```

### 8. `api.viewer`（查看类插件）

**`api.viewer.pickFile(opts)`** —— 弹出系统「打开文件」对话框并读取用户选中的单个本地文件：

```js
var f = await api.viewer.pickFile({
  title: '选择 JSON 文件',   // 对话框标题
  label: 'JSON 文件',        // 文件类型过滤的显示名
  extensions: ['json'],      // 扩展名（不带点）
  maxBytes: 24 * 1024 * 1024 // 上限，默认 32MB，最大 256MB
});
// 取消：{ canceled: true }
// 失败：{ ok: false, error: '文件过大…' }
// 成功：{ ok: true, name, ext, size, mime, dataUrl, text? }
//   dataUrl = data:<mime>;base64,…  （图片 / PDF / 音视频 / iframe 预览用）
//   text    = UTF-8 文本内容        （文本、代码、HTML、SVG、Markdown 等）
```

**`api.viewer.open(opts)`** —— 打开浏览器提供的「插件查看器」覆盖层（覆盖工具栏以下区域，隐藏网页视图）：

```js
var v = api.viewer.open({
  title: 'JSON 查看器',
  subtitle: f.name + ' · ' + f.size + ' B',
  icon: '<svg …>',
  onClose: function () { /* 释放 blob URL 等 */ }
});
// v.root        —— 内容区容器（HTMLElement），插件在这里构建界面
// v.setTitle(text) / v.setSubtitle(text) / v.setIcon(svg)
// v.close()     —— 关闭并触发 onClose
// v.isOpen()    —— 查看器是否仍打开
```

查看器约定：

- 关闭方式：右上角 × 按钮、`Esc`、打开其它面板/切换标签/地址栏导航时自动关闭；同一时间只有一个查看器；
- 插件只操作 `v.root` 内的 DOM，不要改动浏览器其它区域；
- 可复用内置样式类，与浏览器风格（含深色主题）保持一致：

| 类名 | 用途 |
|---|---|
| `pv-bar` | 工具栏行 |
| `pv-btn`（加 `on` 为激活态） | 工具按钮 |
| `pv-info` | 工具栏右侧灰色说明文字 |
| `pv-body`（加 `center` 居中） | 可滚动内容区 |
| `pv-pane` | 铺满的 iframe（预览 HTML/Markdown/PDF） |
| `pv-pre`（加 `nowrap` 不换行、`no-ln` 隐藏行号） | 等宽源码区 |
| `pv-msg` | 居中提示（可含 `<b>` 标题） |
| `pv-checker` | 透明棋盘格背景（SVG/图片预览） |
| `pv-line` / `pv-ln` / `pv-txt` | 带行号的文本行 |
| `pv-tk-key / pv-tk-str / pv-tk-num / pv-tk-lit / pv-tk-null` | JSON 语法高亮 |

安全要点：

- 预览不可信 HTML / Markdown 请用 `<iframe sandbox>`（默认不带 `allow-scripts`，HTML 查看器插件提供「脚本」开关）；
- SVG 用 `<img>` 渲染可避免脚本执行；
- `URL.createObjectURL(blob)` 创建的地址在 `onClose` 里 `URL.revokeObjectURL` 释放。

---

## 五、从零制作一个插件（完整流程）

以「复制当前页为 Markdown 链接」为例：

### 第 1 步：准备仓库

```bash
git clone https://gitee.com/WiseWang1013/go-explorer-plugins.git   # 或 GitHub 地址
cd go-explorer-plugins
```

仓库只依赖 Node.js（零第三方依赖），打包工具 `tools/pack.js` 直接可用。

### 第 2 步：复制模板

```bash
cp -r plugins/template plugins/my-plugin
```

目录名必须与 `plugin.json` 里的 `id` 一致（`my-plugin`）。

### 第 3 步：编写 `plugin.json`

修改 `id`、`name`、`nameEn`、`version`、`description`、`tags`、`permissions`、`icon`，按需增加 `settings`、`minAppVersion`。

### 第 4 步：编写 `main.js`

```js
(function () {
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1.5 1.5"/><path d="M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1.5-1.5"/></svg>';

  async function copy() {
    var tab = await api.tabs.getActive();
    if (!tab || !/^https?:/i.test(tab.url || '')) { api.notify('当前没有可复制的网页'); return; }
    var title = String(tab.title || tab.url).replace(/\s+/g, ' ').trim();
    var md = '[' + title.replace(/([\[\]])/g, '\\$1') + '](' + tab.url.replace(/\)/g, '%29') + ')';
    api.clipboard.write(md);
    api.notify('已复制：' + md);
  }

  api.toolbar.addButton({ id: 'copy-md', title: '复制为 Markdown 链接', icon: ICON, onClick: copy });
})();
```

要点：所有异步操作返回 Promise 并 `await`；顶层不抛未捕获异常；只使用 ES2017 及以下语法。

### 第 5 步：本地打包与校验

```bash
node tools/pack.js          # 生成 dist/<id>-<version>.zip 并更新 registry.json
node tools/pack.js --check  # 校验 registry.json 与 dist 包的大小 / SHA-256 一致
```

输出示例：

```
✓ my-plugin-1.0.0.zip  968 B  sha256=1a2b3c…  (2 files)
registry.json 已更新
```

### 第 6 步：在浏览器里安装测试

把仓库推送到 Gitee / GitHub（见第 7 步），或在本地把仓库推送到任一镜像后：打开浏览器 **设置 → 插件 → 刷新**，找到插件点「安装」；点击工具栏新按钮验证效果；「已安装插件与设置」里确认设置项表单变化后插件实时响应。

调试小技巧：

- 插件加载或 `onClick` 出错时，浏览器底部会弹出 `插件出错 …`/`加载失败 …` 的 Toast，同时在控制台打印 `[UI]` 日志；
- 修改插件后：升 `version` → 重新 `pack.js` → 推送 → 商店里点「刷新」，卡片会出现「更新」按钮，点击即可覆盖安装；
- 先在桌面版调试、再兼顾 Electron 22 兼容版（避免新语法）。

### 第 7 步：发布到双仓库

```bash
node tools/pack.js --check
git add -A
git commit -m "plugin: my-plugin v1.0.0"
git push origin main   # GitHub
git push gitee main    # Gitee
```

两端的 `registry.json` 与 `dist/` 必须保持完全一致（同一个 commit 推到两个远程即可）。

发布后：浏览器商店刷新（清单缓存 60 秒）即可看到并安装，无需重新发布浏览器本体。

---

## 六、版本与发布规则

1. **版本只增不减**：改了 `main.js` 或 `plugin.json` 必须升 `version`（`x.y.z`）；`dist/` 旧版本包可保留，但 `registry.json` 永远指向新包；
2. **`id` 发布后不可更改**（用户数据按 `id` 存储）；
3. **不要手改 `registry.json` 的 `size` / `sha256`**，统一由 `node tools/pack.js` 生成；
4. 两个仓库的清单与包必须一致，用户选 Gitee 或 GitHub 下载源都能装到同样内容；
5. 插件目录名必须与 `id` 完全一致，`plugins/template/` 不会进入清单；
6. 不合规的插件（读取敏感数据、加载远程脚本、广告弹窗、劫持下载或搜索引擎）会被移出 `registry.json`。

---

## 七、当前官方插件一览

| 插件 | 说明 | 用到的 API |
|---|---|---|
| `copy-link-md` | 复制为 Markdown 链接：一键复制当前页 `[标题](链接)`，支持 Markdown / 纯文本 / HTML 格式 | `toolbar`、`tabs`、`clipboard`、`notifications`、`settings` |
| `page-dark` | 网页深色模式：反色护眼，可调强度、保护图片视频原色 | `toolbar`、`styles.setPageCSS`、`settings` |
| `view-html` | HTML 文件查看器：预览 / 源码切换、脚本开关、复制源码 | `viewer`、`toolbar`、`clipboard`、`settings` |
| `view-pdf` | PDF 阅读器：内置 PDF 引擎阅读本地文档 | `viewer`、`toolbar` |
| `view-svg` | SVG 矢量图查看器：棋盘格预览、适应窗口 / 100% / 缩放、源码 | `viewer`、`toolbar`、`clipboard` |
| `view-image` | 图片查看器：PNG / JPG / GIF / WebP / BMP / ICO / AVIF，缩放与尺寸信息 | `viewer`、`toolbar` |
| `view-markdown` | Markdown 阅读器：标题 / 列表 / 代码块 / 表格 / 链接渲染，可切源码 | `viewer`、`toolbar`、`clipboard` |
| `view-json` | JSON 查看器：格式化 / 单行、语法高亮、解析错误提示 | `viewer`、`toolbar`、`clipboard` |
| `view-text` | 文本 / 代码查看器：行号、自动换行、字号、复制 | `viewer`、`toolbar`、`clipboard` |
| `view-media` | 音视频播放器：本地音频 / 视频，循环播放、时长显示 | `viewer`、`toolbar` |

---

## 八、安全约定与常见问题

**安全约定**

- 插件代码以界面同等权限运行，请只安装来自本仓库（或可信镜像）的插件；
- 禁止：读取/上传 Cookie、密码、浏览记录；动态加载远程脚本；修改浏览器程序文件；弹窗广告；劫持下载或搜索引擎；
- `api.viewer.pickFile` 只能读取用户在系统对话框中**主动选择**的单个文件，文件不会离开本机。

**常见问题**

- **Q：为什么安装后没有变化？** 检查 `plugin.json` 的 `id` 与目录名是否一致、`main.js` 是否抛错（看 Toast 提示和控制台）；确认 `registry.json` 里的 `sha256` 与 zip 一致（`pack.js --check`）。
- **Q：改了插件商店没显示更新？** 必须升 `version` 后重新 `pack.js` 并推送；商店清单有 60 秒缓存，点「刷新」。
- **Q：能用 `fetch` 请求远程接口吗？** 规范禁止加载远程脚本；如需联网请在说明里如实告知，不要把用户数据发到第三方。
- **Q：查看器能开多个吗？** 不能，同一时间只保留一个查看器；被新查看器或切换标签关掉后 `v.isOpen()` 为 `false`。
- **Q：如何修改设置项？** 在 `plugin.json` 的 `settings` 增加定义，重新打包发布；浏览器设置页会自动生成表单，用户已保存的值优先于 `default`。

更精简的框架契约见 [PLUGIN-SPEC.md](PLUGIN-SPEC.md)。
