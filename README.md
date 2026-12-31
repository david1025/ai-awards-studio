# AI Awards Studio · 颁奖典礼视频生成器

把奖项、提名、获奖者与颁奖词变成具有仪式感的黑金颁奖视频。来自 0xAI 2026 AI 大模型年度颁奖盛典的真实制作实践，提取原创立体奖杯、提名画面、原速旁白时间轴和逐帧编码器，整理为独立、可重复使用的工作台。

**适合** AI 年度评选、公司年会、产品与项目评奖、游戏评选、社区颁奖活动等。

![工作台](docs/images/workbench.png)

| 提名画面 | 获奖揭晓 |
| --- | --- |
| ![提名](docs/images/nominees.png) | ![揭晓](docs/images/winner.png) |

## 可以做什么

- 从 1 到 40 个奖项自由增删、排序，支持每个奖项 0–4 个其他提名者。
- 设置活动名称、年份、主办方、主题色、评选说明、片尾、获奖理由和指标。
- 原创 Three.js 多面体奖杯、金色月桂、动态光环、开场、提名、揭晓和获奖理由画面。
- 上传授权 Logo、背景音乐和分段录音，在浏览器播放、拖动时间轴并试听。
- 旁白与字幕分开编辑。录音超过画面时长时自动延长场景，**不加速、不裁切原始人声**。
- 本地媒体缓存，重新打开页面恢复；按段下载原始录音。项目 JSON 可移植，媒体需另行保存。
- MP4（H.264 / AAC）或 WebM，1920×1080 / 30 或 60 FPS，按帧编码；支持整场、单片段或 2 秒导出测试。
- SRT 字幕、纯文字项目 JSON 导入导出。
- 可选火山方舟配音接口：输入自己的 API Key，选预设音色，明确确认后生成当前段。手动录音导入完全无需 API Key。

## 快速开始

需要 Node.js 20 或更高（建议 Node.js 22）、npm、支持 WebGL2/WebCodecs 的桌面 Chrome 或 Edge。安装依赖后可以离线编辑和渲染，不需要模型 API。

```bash
npm ci
npm run dev
```

打开终端显示的本地地址。先用默认虚构示例熟悉流程，或点击「2026 AI 年度示例」加载 14 个实际奖项。按照右栏设置活动与奖项，左栏检查节目时间轴并导出。推荐第一次选择「当前片段前 2 秒测试」。长视频保存到磁盘，保持浏览器页面打开。

```bash
npm run build
npm run preview
```

生产构建是静态网站。纯离线编辑、预览、手动音频导入、文件导出不依赖 Python。不要将配音接口暴露到公网。公开部署需自行考虑目标浏览器的 WebCodecs 支持。

### 可选：真实火山方舟配音

仅在自己已有授权及用量额度时使用。Python 3.10+，无需额外 Python 依赖。在另一个终端执行：

```bash
npm run voice
```

服务仅绑定本机 127.0.0.1:8765，工作台通过同源代理访问。选择片段，输入 API Key，再点「生成当前段」并确认可能产生费用。可试听、下载原始录音、保存本地缓存。供应商失败、断网或超时后先核对用量再重试；不自动重试，不自动生成整场。模型和预设音色支持取决于供应商对当前账号的实际授权。

密钥仅在输入框和当前请求内使用，**不写入项目、日志、浏览器存储或 Git**。默认不发网络请求，不含任何个人复刻音色或原始录音。

### 制作一场新的颁奖典礼

1. 先导出旧项目 JSON、下载旧录音并保存原始音乐/Logo；切换示例会清理当前活动的本地媒体缓存。
2. 输入活动名、主办方、年份、主题色、评选说明和片尾。
3. 逐项编辑奖项、提名、获奖理由与指标；添加、删除或上下移动奖项。
4. 在时间轴选片段，可分别编辑实际读音和屏幕字幕。例如字幕保持 Qwen，旁白念「千问」。
5. 导入自己的授权录音，或按段使用可选配音服务。时间轴依据实际音频长度延长。
6. 按需上传背景音乐、Logo，试听检查；选择 1080P60 MP4 或 WebM 导出。
7. 从同一时间轴下载 SRT。

项目仅保存文本配置（localStorage），录音、Logo、音乐以 IndexedDB 保存。更换浏览器、地址端口、清除网站数据或用户手动切换示例会影响本地 cache。请把真正的原始素材另行备份。导出的 JSON 不包含媒体或任何密钥。

## 2026 年度示例及授权边界

- [14 个奖项的可编辑配置](examples/2026-ai-awards.json)
- [原始 63 段旁白文字台本](examples/2026-original-voice-script.json)
- [当时的评选依据与来源](examples/2026-sources.md)

该评选仅代表 0xAI 的个人观点，资料截至 2026-12-31，不是官方排行。示例默认不携带品牌 Logo、视频、原声复刻、外部截图或音乐。这一通用模板根据所导入录音动态生成新时间轴，并非对当时已发布 10 分 08 秒成片的逐帧复刻；原版制作工程及素材另行保留。

查看 [素材与授权说明](docs/ASSETS.md)、[架构和配置说明](docs/ARCHITECTURE.md)、[安全与隐私](SECURITY.md)、[本地验收记录](docs/ACCEPTANCE.md)。

## 开发和验证

```bash
npm test
npm run test:tts
npm run build
npx playwright install chromium
TEST_FORMAT=webm npm run test:browser
```

macOS 上已安装桌面 Chrome 时可运行 `BROWSER_CHANNEL=chrome npm run test:browser` 走真实 H.264/AAC 导出测试。测试生成物放在 `artifacts/`（Git 忽略）。浏览器测试使用纯静音测试夹具，不使用真实云配音额度。

## English quick start

AI Awards Studio creates configurable awards ceremony videos with a 3D trophy, nominee cards, winner reveals, captions, optional voiceover and local audio. Run `npm ci && npm run dev`, open the localhost URL, edit a sample project, import your licensed media and export a 1080p video. Voice clips are kept at their original rate and the timeline expands to fit. The 2026 AI Awards example includes text only; third-party logos, music and reference recordings are not bundled. Optional Ark TTS requires your own key, provider access and explicit per-request confirmation.
