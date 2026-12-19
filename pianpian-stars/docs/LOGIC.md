# 游戏运行逻辑与验收

## 入口与场景

`src/page.html` 是模板。`tools/build.cjs` 依次注入样式、Three.js、配置、WebP、声音、特效、双猫和主流程。`src/song.js` 在主流程音乐部分展开。`play/index.html` 运行时不再读取外部 JSON。`play/cats.html` 是独立的模型工作台。`tools/catalog.cjs` 输出 CSV 并把手册编入 `START.html`。

导航有六章，游戏内部有八个场景。月牙泉章包含近景、行走、收集完成三个场景。`src/main.js` 的 `go` 负责切换和准备美术。`later` 使用序列号约束延时操作。跨章后旧计时器不应向新场景写入。

| 状态 | 主要入口 | 验收条件 |
| --- | --- | --- |
| cover | `init`、`secret`、`start` | 可以点纸星星读彩蛋，用户动作触发声源。 |
| oasis | `firstStar`、`picked` | 近景点亮第 1 颗，口袋数变为 1。 |
| walk | `World.seek`、`setWalk` | 点目标或沙面移动。后四颗按次序出现，三花跟随。 |
| run | `go`、`look` 按钮 | 口袋显示 5 颗，显示最后一句祝福，可进入星空。 |
| stars | `buildWings`、`grab`、`lightOne` | 伙伴延时补另一侧。十个星点全部亮起，出现「翩翩」、蝴蝶和继续按钮。 |
| music | `startMusic`、`hitBell`、`listenPhrase` | 允许点击、滑奏、句尾长按和示范，完成后可合奏、重试或继续。 |
| wish | `fitWishes`、`chooseWish`、`blowOut` | 未选愿时不可提前熄灭，可多选或全选，成功后两人睁眼。 |
| lights | `souvenir`、`showPhoto` | 点天空触发烟花，保存 1080 × 1920 PNG，重玩返回封面。 |

## 运行时分工

- `src/world.js` 管理透视投影与近景镜头，负责 WebGL 和 Canvas 回退。`slots[0]` 为近景的占位，行走目标从 `slots[1]` 开始。`World.look` 触发双侧猫咪抬爪，`World.engine` 可用于确认实际走的渲染路径。
- `src/score.js` 使用 Web Audio 合成旋律与反馈声。只有一个总输出。进入音乐章暂停环境旋律。静音偏好保存在 `pianpian-stars-muted-v3`，同源标签通过 `pianpian-birthday-sound-v3` 协调。按 M 可切静音。弱化动态、切后台和跨页恢复均需检查。
- `src/song.js` 中，`bars` 记录四句边界。第 6、12、19、25 个音是长按。演奏后进入自由弹琴，钢琴热区与音乐盒原图对齐。没有独立的背景 MP3 或录制人声需要搬运。
- `src/effects.js` 负责星空、尘粒和烟花。`src/sparks.js` 负责触摸反馈、飞行动画和蝴蝶等前景效果。`src/design.css` 负责蝶翼扇动、火苗、人物画面切换和竖屏布局。
- 心愿选择只在本次页面会话内使用。刷新不恢复整章进度。照片由本地 Canvas 绘制。没有麦克风录音、远程存档或后台上传接口。

## 回归脚本

| 命令 | 覆盖内容 |
| --- | --- |
| `node tools/check.cjs` | 默认输入、贴图尺寸、模板语法、成品与清单一致性、模型绑定和反例。 |
| `node qa/shoulder.cjs` | 双猫精细和轻量网格中，肩胸连通与腕部连续性。 |
| `node qa/solo.cjs` | Chrome 390 × 844、桌面 1280 × 850、360 × 640 强制兼容图集，检查主流程、保存和重玩。 |
| `node qa/audio.cjs` | 静音偏好、输出与多标签页。 |
| `node qa/reprise.cjs` | 示范恢复、取消长按、25 音、回放、重试和跨章。 |
| `node qa/edges.cjs` | 三种竖屏尺寸上的尾巴和地面边界。head 为几何近似距离，交错遮挡需看实际画面。 |
| `node qa/studio.cjs` | 工作台的六个视角、抬爪、素模、轻量切换和彩蛋。 |
| `node qa/webkit.cjs` | 390 和 360 宽度的 WebKit 路径，重点检查窄屏与滚动。 |

浏览器脚本需按 [部署说明](DEPLOY.md) 准备环境。`qa/lab.cjs` 在 `.aitest/` 暂存测试页，将可控时钟与观测函数插入临时副本。正式游戏没有这些测试入口。部分用例固定了交接时的 11 项心愿、25 音和原有操作顺序。若设计刻意改变，同步更新对应断言和验收图。

## 交接时的检查范围

已在 Windows 上使用 Chrome、Edge 和 Playwright WebKit 的模拟设备检查。重点操作包含两只猫的视线和尾巴、前肢上抬、追星起步遮挡、完成后点名字、长按中断、选愿滚动、静音和保存合照。不同操作系统的字体、GPU、手机真机、微信内网页和分享卡仍需要在目标设备复核。没有把原电脑测试缓存放进可发布源码。
