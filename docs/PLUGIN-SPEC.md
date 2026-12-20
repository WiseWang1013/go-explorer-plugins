# Go Explorer 插件开发规范

> 版本 1.0 · 适用于 Go Explorer 1.0.0 Beta 及以上版本
> 本规范是插件框架的契约：**之后所有插件都必须按照本框架编写**，浏览器只加载符合本规范的插件包。

## 1. 仓库与目录结构

插件统一存放在 GitHub 与 Gitee 两个镜像仓库：

- Gitee：<https://gitee.com/WiseWang1013/go-explorer-plugins>
- GitHub：<https://github.com/WiseWang1013/go-explorer-plugins>

```
go-explorer-plugins/
├─ registry.json          商店清单（插件列表 + 每个包的路径 / 大小 / SHA-256）
├─ schema/plugin.schema.json   plugin.json 的 JSON Schema
├─ docs/PLUGIN-SPEC.md     本规范
├─ tools/pack.js           打包工具：生成 dist/*.zip 并更新 registry.json
├─ plugins/
│  ├─ <plugin-id>/
│  │  ├─ plugin.json       插件清单（必需）
│  │  ├─ main.js           入口脚本（必需，可在 plugin.json 用 main 改名）
│  │  └─ …                 其他资源（图标、样式、脚本）
│  └─ template/            最小模板（不进入商店清单）
└─ dist/
   └─ <plugin-id>-<version>.zip   可直接下载的插件包
```

浏览器通过这些地址读取插件仓库（用户可在插件商店里选择下载源）：

| 下载源 | 清单地址（registry.json 所在目录） |
|---|---|
| Gitee | `https://gitee.com/WiseWang1013/go-explorer-plugins/raw/main` |
| GitHub | `https://cdn.jsdelivr.net/gh/WiseWang1013/go-explorer-plugins@main`（首选，国内可直连；备用：`https://raw.githubusercontent.com/WiseWang1013/go-explorer-plugins/main`、`https://github.com/WiseWang1013/go-explorer-plugins/raw/main`） |

`registry.json` 中 `file` 相对于仓库根目录，例如 `dist/copy-link-md-1.0.0.zip`。

## 2. 插件包（zip）格式

- 扩展名 `.zip`，**根目录直接**放 `plugin.json`、`main.js` 与资源，不要多套一层文件夹。
- 文件数量 ≤ 400，单文件 ≤ 16 MB，解压后总大小 ≤ 64 MB。
- 路径不能包含 `..`、绝对路径、盘符、Windows 保留名。
- 支持存储（Store）与 Deflate 两种压缩方式；文件名使用 UTF-8 编码。
- 浏览器安装时会校验 zip 的 `size` 与 `sha256`（与 `registry.json` 一致），再解压并校验 `plugin.json`。

## 3. `plugin.json` 清单

完整 JSON Schema 见 `schema/plugin.schema.json`。

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 唯一 ID：`^[a-z0-9][a-z0-9._-]{1,47}$`，**必须与插件目录名一致**，注册表内唯一；安装后不可更改 |
| `name` / `nameEn` | 是 | 中文 / 英文名称（≤ 60 字） |
| `version` | 是 | 语义化版本 `x.y.z`；改代码必须升版本号 |
| `description` / `descriptionEn` | 推荐 | 商店卡片描述（≤ 240 字） |
| `author` | 推荐 | 作者名 |
| `homepage` | 否 | 项目主页 |
| `tags` | 否 | 最多 8 个标签，用于商店搜索 |
| `minAppVersion` | 否 | 最低浏览器版本，默认 `1.0.0` |
| `main` | 否 | 入口脚本，默认 `main.js` |
| `icon` | 否 | 内联 SVG 字符串（`<svg viewBox="0 0 24 24">…`，描边风格、`currentColor`，≤ 4000 字符）；不允许 `<script>` 与 `on*` 事件 |
| `permissions` | 否 | 能力声明：`toolbar`、`tabs`、`clipboard`、`page-style`、`notifications`、`settings` |
| `settings` | 否 | 设置项数组，浏览器设置页会自动生成表单（见 §5） |

## 4. 入口脚本 `main.js` 与运行时 API

入口脚本在浏览器界面（渲染进程）中执行，脚本顶层可直接使用全局 `api` 对象；也可以像示例插件那样把逻辑封装进函数。
要求：

- 只使用 ECMAScript 2017 及以下语法（需兼容 Electron 22 / Chromium 108 的兼容版与 x86 版）。
- 不访问 `window.goExplorer` 以外的内部对象，不操作 DOM（工具栏按钮由 `api.toolbar` 创建），不加载远程脚本。
- 所有异步操作都返回 Promise；顶层不要抛未捕获异常（加载失败会在控制台告警，不影响浏览器）。
- 一个插件可注册多个工具栏按钮，`id` 在插件内唯一。

### `api` 对象

```js
api.plugin
// { id, version, name, manifest }  插件自身信息

api.toolbar.addButton({ id, title, icon, onClick })
// 在浏览器工具栏（下载按钮左侧）添加一个图标按钮
//   id      string   按钮 ID（插件内唯一）
//   title   string   悬停提示
//   icon    string   内联 SVG 字符串
//   onClick function 点击回调（可 async）
// 返回句柄：{ remove(), setTitle(text), setActive(bool) }

api.tabs.getActive()   → Promise<{ id, title, url } | null>   当前标签页
api.tabs.list()        → Promise<[{ id, title, url }]>         全部标签页
api.tabs.create(url?)  → void                                  新标签页打开

api.clipboard.write(text) → void       写入剪贴板
api.clipboard.read()      → Promise<string>

api.notify(text)          → void       在浏览器底部显示轻提示

api.styles.setPageCSS(css) → void      向所有网页标签注入 CSS（传空字符串清除）
// 通过 webContents.insertCSS 注入，网页跳转后自动重新注入；不会作用于新标签页 / 设置页

api.settings.get()        → Promise<object>          读取当前插件的全部设置值
api.settings.set(patch)   → Promise<object>          合并写入设置（会触发 onChange）
api.settings.onChange(fn) → unsubscribe              设置变化回调 fn(settings, key, changed)
```

### 权限声明

`permissions` 用于向用户说明插件用到的能力，浏览器在安装时展示；当前版本所有插件共享同一套 `api`，不声明权限不会获得额外系统权限，也不会被拒绝调用。请在插件说明里如实声明，便于后续版本做细粒度授权。

## 5. 设置项（集成到浏览器「设置 → 插件」）

在 `plugin.json` 的 `settings` 中声明，浏览器会自动在「设置 → 插件 → 已安装插件」里为该插件生成表单，值保存在浏览器数据的 `data/plugins-state.json`，插件通过 `api.settings` 读取和监听。

| 字段 | 说明 |
|---|---|
| `key` | 必填，`^[a-zA-Z0-9_.-]{1,40}$` |
| `type` | `text` / `textarea` / `number` / `boolean` / `select` |
| `label` / `labelEn` | 显示名称 |
| `default` | 默认值 |
| `hint` / `hintEn` | 说明文字 |
| `min` / `max` | `number` 类型的范围（自动夹取） |
| `options` | `select` 的选项：字符串或 `{ value, label, labelEn }` |

## 6. 开发、打包与发布流程

```bash
# 1. 复制模板
cp -r plugins/template plugins/my-plugin
# 修改 plugins/my-plugin/plugin.json 的 id（=目录名）、name、version、settings…
# 2. 打包 + 更新 registry.json（纯 Node，无依赖）
node tools/pack.js
# 3. 校验清单与 dist 包一致
node tools/pack.js --check
# 4. 提交并推送到 Gitee / GitHub 两个镜像仓库（保持完全一致）
git add -A && git commit -m "plugin: my-plugin v1.0.0" && git push origin main && git push gitee main
```

发布规则：

1. **版本只增不减**：修改插件必须同时升级 `version`，`dist/` 旧版本包可以保留，但 `registry.json` 指向新包（`<id>-<version>.zip`）。
2. 每个插件的 `id` 一旦发布不可更改（用户数据按 `id` 存储）。
3. GitHub 与 Gitee 两个仓库的 `registry.json`、`dist/` 必须保持一致；用户无论选哪个下载源都应能安装到同样的插件。
4. 不要手工编辑 `registry.json` 的 `size` / `sha256`，统一由 `node tools/pack.js` 生成。
5. 浏览器插件商店的「刷新」有 60 秒缓存；发布后用户刷新即可看到新插件。

## 7. 示例插件

| 插件 | 说明 | 用到的 API |
|---|---|---|
| `copy-link-md` | 工具栏按钮一键复制当前页为 `[标题](链接)`，可选 Markdown / 纯文本 / HTML 格式 | `toolbar`、`tabs`、`clipboard`、`notifications`、`settings` |
| `page-dark` | 网页深色模式：注入 CSS 反色，可调强度、保护图片视频原色 | `toolbar`、`styles.setPageCSS`、`settings` |
| `template` | 最小模板：一个按钮 + 一个文本设置 | 入门 |

## 8. 安全与审核约定

- 插件代码以浏览器界面同等权限运行，请只安装来自本仓库（或你信任的镜像）的插件。
- 禁止：读取/上传 cookie、密码、浏览记录；动态加载远程脚本；修改浏览器程序文件；弹窗广告；劫持下载或搜索引擎。
- 商店清单由维护者通过 `tools/pack.js --check` 校验 `sha256` 后合并；不合规插件会被从 `registry.json` 移除。

## 9. 兼容性

- 插件需同时兼容标准版 x64（Electron 45 / Chromium 142+）与兼容版 x64、轻量版 x86（Electron 22 / Chromium 108）。
- 入口脚本按 Chromium 108 可运行编写，不要使用 `Array.prototype.at`、`structuredClone` 等较新 API；需要时自行写兼容代码。
