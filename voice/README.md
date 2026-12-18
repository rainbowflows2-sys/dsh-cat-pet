# 桌宠配音源文件

**40 条（原有 26 条点击台词 + 新增 14 条剧情/道具/契约台词）× 3 语**，命名即语音键：

- 中文：`voice/<键>.wav`
- 英文：`voice_en_cnref/<键>.wav`
- 日文：`voice_ja_cnref/<键>.wav`

新增 14 键：`story-20/40/60/80/100`、`item-monster/wasabi/triple-cat/table/fufu-small/fufu-large/food`、`contract-1/2`。

| 项 | 值 |
|---|---|
| 音色来源 | 本人录音 `szm4.mp3` 67.75–78.70 s（「资本家给我们灌输这些东西…」那段） |
| 模型 | Qwen3-TTS-12Hz-1.7B-Base，本地 CPU，无情绪开关（语气由参考音节奏决定） |
| 格式 | 44.1 kHz / 16 bit / 单声道，峰值 −3 dBFS，首尾 8 ms 淡入淡出，已降噪 |
| 最长一条 | 英文 `story-100.wav` 5.73 s（剧情/道具面板播放，不受气泡 2200 ms 限制） |

## 运行时用的是哪份

浏览器里播的不是这些 wav，而是它们的 Opus 版（32 kbps 单声道），以
`data:audio/ogg;base64,...` 内嵌在 `client.js` 的 `VOICE_ZH` / `VOICE_EN` / `VOICE_JA` 里（每个 40 条）。
这样不用给 Host 加静态路由，插件还是单文件。

## 改了配音以后

1. 换掉三个目录里对应的 `.wav`；
2. 跑 `python D:\deepseek2\scripts\embed_new_voice.py`（会从三个目录重新编码 Opus、重建三个 VOICE 对象并备份旧 `client.js`）；
3. 刷新页面。

台词文本在 `client.js` 的 `LINES` / `STORY` / `SHOP` / `GAME_UI` 里，音频只按语音键查表。

## 新增 14 条里改动过的念法（只改 TTS 输入，字幕不变）

- 中文 `contract-2` 实际念到三个「啊」（`撒了你啊啊啊`）；
- 日文 `contract-2` 用假名写「ころすぞ！」，避免模型念崩；字幕仍是 `殺すぞぉぉぉ！`；
- 日文 `item-fufu-small` 用假名写「みどりねこふふ」；
- 日文 `item-fufu-large` 的「穿いてない」改成「着ていない」，否则模型会念成肯定句。
