# voice_en_cnref —— 英文配音（待放入）

以 `voice/`（中文，szm4 中文参考段）为音色参考，逐句配英文。文件名必须与中文一一对应：

```
woken-1  woken-2
annoyed-1  annoyed-2  annoyed-3
furious-1  furious-2  furious-3  furious-4
sincere-1  sincere-2
petted-1  petted-2  petted-3  petted-4  petted-5
sarcasm-1  sarcasm-2  sarcasm-3  sarcasm-4  sarcasm-5
idle-1  idle-2  idle-3  idle-4  idle-5
```

共 26 条。格式：**WAV / 单声道 / 44.1kHz / 16bit**（若要压体积可给 OGG-Opus）。

对应文本见 `DESIGN.md` 的 `en` 表，或 `client.js` 里 `LINES.en`。

放入后执行 `.tools/build_voice.py`（届时提供）把它们转成内联 clip，写进 `VOICE_EN`，再重装插件即可。
