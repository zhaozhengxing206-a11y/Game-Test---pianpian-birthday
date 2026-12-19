# 翩翩的星星

**一起摘星版** 是一款手机竖屏单人生日游戏。玩家和三花猫在月牙泉边捡起五颗星，点亮蝴蝶星座，再用五个星铃弹奏生日歌。许下心愿后可以吹灭蜡烛，放烟花并保存合照。

![月牙泉、蝴蝶星座和生日愿望](docs/images/scenes.jpg)

## 先打开哪个文件

| 想做什么 | 打开这里 |
| --- | --- |
| 在新电脑上看项目 | [START.html](START.html)，离线资源索引、手册和预览入口 |
| 只玩或只发送游戏 | [play/index.html](play/index.html)，独立文件，使用浏览器打开 |
| 检查 3D 模型 | [play/cats.html](play/cats.html)，支持旋转、放大、素模和抬爪 |
| 交给另一位 AI | [AGENTS.md](AGENTS.md) 和 [AI_HANDOFF.md](AI_HANDOFF.md) |
| 调整数值与文案 | [Excel 参数工作簿](catalog/GameTables.xlsx) 和 [配表手册](docs/PARAMETERS.md) |
| 整理插画、修改双猫 | [美术手册](docs/ART.md) 和 [资源清单](catalog/assets.csv) |
| 改玩法与部署 | [运行逻辑](docs/LOGIC.md) 和 [迁移说明](docs/DEPLOY.md) |

从 GitHub 下载时，在仓库主页选择 **Code**、**Download ZIP**，完整解压，在 `pianpian-stars` 文件夹中开始工作。网页文件在 GitHub 的文件预览里会显示源码。先下载再用浏览器打开。

## 重建并检查

在这个目录打开终端。安装 Node.js 20 或以上版本后，直接执行以下命令。常规构建不下载依赖。

```sh
node tools/build.cjs
node tools/catalog.cjs
node tools/check.cjs
```

可选的 `node tools/serve.cjs` 会在本机启动试玩服务。浏览器打开 `http://127.0.0.1:4173/`。只想试玩可直接双击 `play/index.html`。

## 项目边界

- `src/` 存放 HTML 模板、样式、运行逻辑、程序化模型和模型工作台。`config/` 中的 7 份 JSON 是构建读取的配置。
- `art/` 存放原画、实际加载的贴图、双猫兼容图集、遮蔽数据、字体和分享物料。`vendor/` 随附 Three.js 与许可文件。
- `tools/` 和 `qa/` 分别存放构建及资源工具和回归测试。`catalog/` 是给美术、策划和开发查阅的清单与配表。`docs/` 存放手册和验收参考。
- `play/` 和 `START.html` 可以重建。当前目录与仓库根目录的线上首页相互独立。修改源码后须显式发布，原网址才会变化。
- 游戏包含收件人名字与定制插画。分享给其他人之前请复核文案、合照以及旧二维码的去向。原始个人参考照片、访谈检索、账户资料和私人对话没有收进源码。
