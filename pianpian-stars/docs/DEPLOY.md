# 在另一台设备上运行和部署

## 先选目标

| 使用方式 | 最少需要 | 入口 |
| --- | --- | --- |
| 电脑离线试玩 | 支持 JavaScript、WebP 和 Web Audio 的浏览器 | `play/index.html` |
| 查看工作台 | 启用 WebGL 的桌面浏览器 | `play/cats.html` |
| 查阅交接资料 | 浏览器，Excel 可选 | `START.html` |
| 普通修改、重建和校验 | Node.js 20 或以上 | `node tools/build.cjs` |
| 导入表格或制作 ZIP | 上一行工具，加 Python 3.10 或以上 | `tools/import_sheet.py`、`tools/pack.py` |
| 更新字体 | Python、fontTools 和 Brotli | `tools/fonts.py` |
| 图集重绘和浏览器自动化 | Node.js、Playwright 和 Chrome 或 Edge | `tools/atlas.cjs`、`qa/` |

本次验证环境为 Windows、Node.js 24.24.0、Python 3.12.16、Playwright 1.62.1。字体工具验证版本为 fontTools 4.69.1、Brotli 1.2.1。Three.js r160 和两款字体已随包附带。没有后端、数据库、游戏账户或 API 密钥依赖。

## 第一次解压

1. 解压整个 ZIP。不要在压缩软件的预览窗口里运行。若来自 GitHub 的 Code 下载包，先进入仓库目录，再进入 `pianpian-stars`。
2. 双击 `START.html`。点「开始试玩」进入游戏。也可以把 `play/index.html` 单独复制到任意目录，用 Chrome 或 Edge 打开。浏览器需要一次点击才能启动音频。
3. 只想用手机试玩，优先用现有的 [生日网页](https://zhaozhengxing206-a11y.github.io/Game-Test---pianpian-birthday/)，或用下面的局域网方法打开改过的新版本。手机的文件预览器有时不能执行 HTML 内的脚本。
4. 继续开发时，把包含 `package.json` 的整个文件夹交给新的代码助手。让它先读本目录的 `AGENTS.md` 和 `AI_HANDOFF.md`。局部复制 `play/` 无法还原全部制作流程。

## 在电脑上修改

从 [Node.js](https://nodejs.org/) 安装 Node，从 [Python](https://www.python.org/) 安装可选的 Python。终端当前目录应为项目文件夹。路径可以有中文和空格。

```sh
node --version
node tools/check.cjs
node tools/build.cjs
node tools/catalog.cjs
node tools/check.cjs
node qa/shoulder.cjs
```

第一次检查用于确认解压完整。改动源文件后应先构建、刷新清单，再次检查。默认构建不需要 `npm install`，不读取其他项目。若电脑自带 npm，`npm run build` 等价于重建网页并刷新目录，`npm test` 还会做前肢连续性检查。

Windows 可以使用 `py -3` 代替 `python`。macOS 或 Linux 若命令名为 `python3`，把下文各个 `python` 替换为 `python3`。移动资料时不用复制 `node_modules`、虚拟环境或浏览器缓存。

## 手机看改动

```sh
node tools/serve.cjs
```

默认服务只监听本机。主页面为 `http://127.0.0.1:4173/`，模型预览为 `http://127.0.0.1:4173/cats.html`。端口占用时可换成 `node tools/serve.cjs 4174`。

要在手机查看，请让电脑和手机连接同一个可信网络，显式启动局域网模式。

```sh
node tools/serve.cjs 4173 --lan
```

在手机浏览器中打开终端列出的、对应电脑 Wi-Fi 网卡的地址。局域网模式会把游戏与预览提供给能访问该端口的设备。服务只返回这两个 HTML，不列出目录。结束时按 Ctrl+C。若网络隔离或防火墙拦截，改用本机浏览器或已部署的 HTTPS 页面。

## 需要自动化或重做美术时

在项目目录临时安装 Playwright。已有可用安装时可直接使用。此依赖仅供可选工具，不随迁移包复制。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
node qa/solo.cjs
node qa/audio.cjs
node qa/reprise.cjs
node qa/edges.cjs
node qa/studio.cjs
```

脚本默认使用系统 Chrome。只安装 Edge 的 Windows 可用 `$env:CHANNEL='msedge'` 再执行。也可只跑 Edge 触屏流程 `node qa/solo.cjs play/index.html msedge mobile`。WebKit 单独执行 `npx playwright install webkit`、`node qa/webkit.cjs`。浏览器自动化会把截图保存到 `.aitest/`。该目录不在交付列表。

如果使用的包源没有这个版本，选择该源支持的 Playwright 并记录版本，再重新执行以上流程。模型烘焙、图集生成和字体裁剪见 [美术手册](ART.md)。重新生成素材前保留能用的原版。

## 发布到自己的静态站点

默认打包不发布任何网站。需要链接预览图时，把示例替换成实际准备托管的 HTTPS 目录，包含子路径和结尾的斜线。

```sh
node tools/build.cjs --site https://example.org/birthday/
```

这会生成 `site/index.html` 和 `site/share-cover.jpg`。将这两个文件放在目标目录，检查页面和图片分别返回成功响应，手机点击以后能出声，星星能捡、蜡烛能灭、合照能打开。`config/share.json` 里记录的旧网址用于识别历史物料，命令显式传入的地址才会写进新站点。

现有 GitHub 仓库根目录的两个线上文件和本目录分开维护。上传本目录不会自动用新版本替换根目录的游戏。不要将全部开发资料当作公开站点必需的文件。旧二维码和邀请卡仍指向原来的网址。新地址要另做二维码并在手机验证。微信转发缩略图、音频与长按保存需要真机复核。

## 再次打包与核验

```sh
python tools/pack.py
python tools/pack.py --verify releases/pianpian-stars.zip
```

脚本先重建、刷新清单、做基础检查与前肢测试，再按文件白名单生成 `releases/pianpian-stars.zip`。包内附 `SHA256SUMS`。本机可选的 `extras/` 历史录像和设计存档不随日常源码包自动发布。它们不影响游戏运行。

如果解压的是完整迁移包，可以从项目目录运行 `python tools/pack.py --extras extras` 来保留附录，输出 `releases/pianpian-stars-full.zip`。只传给需要接手这些历史资料的人。要核验收到的完整包，运行 `python tools/pack.py --verify "压缩包的实际路径"`，这一步只用 Python 标准库。GitHub 的 Code 下载包由平台生成，不带这份校验清单，请用 `node tools/check.cjs` 检查解压后的工程。

## 常见情况

- 页面显示纯文本。先解压，用浏览器打开 HTML，不要用 GitHub 的源码查看器或聊天附件预览。
- 没有声音。点击开始按钮，检查页面静音开关和同源的另一标签页。静音偏好可能保存在当前浏览器。
- 工作台无法进入。先确认 WebGL 可用。正式游戏可以退回到预绘图集，3D 工作台需要实时 WebGL。
- 配表改完没有生效。先预检并导入，打开该目录下的 `play/index.html`。原生日网页不会自动更新。
- Node 在终端找不到。安装完成后重开终端，核对 `node --version` 和当前目录。Windows 若限制 npm 的 PowerShell 脚本，可直接使用 `node` 命令或 `npm.cmd`。
