# 美术资源与双猫工作台

`START.html` 按场景展示运行贴图，支持搜索和下载原画。`catalog/assets.csv` 记录相对路径、类别、贴图标识、尺寸、文件大小和 SHA-256。文件名与 `config/assets.json` 对照。

## 插画与转场

| 标识 | 场景 | 视觉要求 |
| --- | --- | --- |
| hero | 封面 | 主角优先，双人表情自然，右侧纸星星可点。 |
| chase | 月牙泉、追星、星空 | 共享沙丘底图。保留星座、猫和水面的空间。 |
| box | 生日歌 | 五个星铃和琴键另在程序内定位。更换背景后检查琴键。 |
| wish | 许愿 | 两人闭眼，火苗由页面单独绘制。 |
| blow | 吹气 | 轻微吹气动作，头发稳定。 |
| rise | 过渡 | 与前后帧对齐，避免翻白眼。 |
| awake | 愿望达成 | 两人同时睁眼。 |
| moon | 烟花与合照 | 结尾底图同时用于生成下载照片。 |

`art/masters/` 含上述八幅 941 × 1672 PNG 成图。`art/web/` 是同名的游戏用 WebP。原图为平面成图，没有分层工程。新文件需保留对应尺寸和构图。不要在底图上直接画入按钮、火焰、星点或文字。替换后先测试 360 × 640 和 390 × 844，检查裁切与热点。

游戏直接使用 WebP。更新 PNG 后可用下列工具导出。第一行只输出 `.aitest/hero.webp`，第二行会备份旧贴图并写回。用其他插画标识代替 hero 即可处理相应画面。工具需要 Playwright 和 Chrome。

```sh
node tools/texture.cjs hero
node tools/texture.cjs hero --write
node tools/build.cjs
node tools/catalog.cjs
node tools/check.cjs
```

## 双猫结构

打开 `play/cats.html` 可看同行、对望、看星星、两只猫的单独视图和游戏机位。拖动查看轮廓，滚轮或加减号缩放。切到看星星时按「伸爪摘星」，再切素模确认前肢和胸部从肩到脚掌的过渡。

| 模块 | 负责内容 |
| --- | --- |
| `src/cats/model.js` | 程序化网格、五官、耳朵、项链、挎包、连续前肢和尾巴截面。 |
| `src/cats/rig.js` | 头颈、眨眼、呼吸、步态、前爪和 17 节尾巴骨架。 |
| `src/cats/groom.js` | 稳定的细毛分布、长度与梳理方向。 |
| `src/cats/surface.js` | 光照、纹理、毛尖透明度、蒙皮和交错时的深度偏移。 |
| `src/world.js` | 手机镜头、三花跟随、坐姿互动、遮挡顺序和兼容显示。 |
| `src/studio/` | 预览界面、镜头、操作、截图与同一套猫的不同精度。 |

调整尾巴蓬松感时，`tailProfile` 从根到尖定义 13 个半径倍率。外形截面和运动节点数量不同。只改粗细时保留 `catCurve`、`makeTailRig` 和 `draw` 的深度判断。检查轻量毛束在摆动时是否越出画框。立姿、坐姿都要检查。动作验收图在 `docs/images/`。

## 烘焙、兼容图集和字体

`art/ao/` 中，`ao.json` 是精细站姿，`ao-low.json` 是轻量站姿，`ao-still.json` 是精细坐姿，`ao-sit.json` 是轻量坐姿。每份先白猫后三花。数据按部件和顶点顺序存储，网格拓扑变化后必须一同更新。

改网格或尾部轮廓后，先备份 `art/ao/` 和 `art/atlas/`。烘焙只用 Node，重画兼容图集还需要 Playwright 与带 WebGL 的 Chrome。不要在导出过程中同时修改模型。

```sh
node tools/bake.cjs
node tools/atlas.cjs
node tools/build.cjs
node tools/catalog.cjs
node tools/check.cjs
node qa/shoulder.cjs
node qa/edges.cjs
node qa/studio.cjs
```

`cream.webp` 和 `calico.webp` 均为 2496 × 2944。12 列、16 行，每格 208 × 184。前十二行对应不同方向的站立与走路，后四行用于近景和星空。帧顺序同时由 `tools/atlas.cjs` 和 `src/world.js` 的平面绘制路径约定。兼容版使用预绘帧，视角和毛发细节会比实时 3D 简化。

`art/fonts/` 保存两款 TTF 原字体和两份 WOFF2 子集。Round 用 ZCOOL KuaiLe，Ink 用 Ma Shan Zheng。新增标题或手写字时修改 `tools/fonts.py` 相应字符集并重建。保持原文时可直接用现有 WOFF2。建议安装到独立的虚拟环境。

```sh
python -m pip install fonttools==4.69.1 Brotli==1.2.1
python tools/fonts.py
node tools/build.cjs
node tools/catalog.cjs
node tools/check.cjs
```

## 分享与许可

`art/share/cover.png` 为银河双猫的正式成图，`share-cover.jpg` 为网页分享图。两张 `legacy-` 文件带原网址，仅用于原链接。换域名或项目路径时另制二维码和邀请卡。

游戏插画和分享图为本项目定制生成，源码内没有原始人物参考照片。Three.js r160 的 MIT 文本见 `vendor/three-MIT.txt`。字体许可分别见 `art/fonts/ZCOOLKuaiLe-OFL.txt` 和 `art/fonts/MaShanZheng-OFL.txt`。保留随附许可与署名。项目没有为其余定制代码和插画额外指定开源许可。
