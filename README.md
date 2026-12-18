# 绿猫桌宠（suzume-dsh-cat-pet）

一只住在 DeepSeek Harness 界面底部的绿猫桌宠（同人角色「雀宫スズメ / Suzume」），外加一整套本地小游戏：
喂食、直播训练、PK 比赛、商店、好感度剧情、契约项圈与「重开」。

纯本地运行、无联网依赖；三语（中文 / English / 日本語）；所有素材、配音、BGM 都以 data URI 内联在 `client.js` 里。

<p><img src="assets/icon.png" width="120" alt="绿猫桌宠"></p>

## 功能

### 桌宠

- 每 2.6–6.8 秒沿窗口底部随机换位置；闲置 45 秒以上打盹；
- 点击：跳一下 + 台词气泡 + 语音（7 个槽位 26 句 + 契约专属 2 句；中英日三语）；
- 拖动移动；右下角（透明热区）拖动改大小 36–160px；右键「恢复默认大小」；
- 右键菜单：静音 / 音乐 / 归位 / 恢复默认大小 / 关闭 / 换个心情 / 小游戏 / 戴上项圈·取下项圈 / 玩法 / 语言 / 关于；
- 「静音」同时屏蔽气泡和声音；「音乐：开 / 关」控制小游戏 BGM；
- 契约项圈（绳套）戴在头顶上方；右键「戴上项圈 / 取下项圈」分别播 `contract-1` / `contract-2`；
- 菜单、气泡、对话、帮助全部三语，跟随存档里的 `lang`。

### 小游戏（右键 → 小游戏）

四个页签：**喂食 / 直播 / PK / 商店**（顶部还有硬币、好感度、五项等级、音乐开关）。

| 玩法 | 说明 |
|---|---|
| 喂食 | 10 硬币 → 体力 +1（上限 100） |
| 直播（训练） | 4 个项目：跑步（↑ 跳）、游泳（↑↓）、飞行（↑↓ 穿缝隙）、攀爬（←→ 换壁）；30 秒；撞障碍失败；存活按硬币数 +3 / +6 / +9 等级；速度和障碍大小随机递增 |
| PK（比赛） | 5 场：跑步 / 游泳 / 飞行 / 攀爬 / 综合测试；按对应等级 20 / 40 / 60 / 80 / 100 解锁；自动跑、第一名拿奖励（300–900 硬币） |
| 商店 | 8 件道具：食物、魔爪、山葵、三倍厚猫、圆角桌子、小猫 fu、大猫 fu、契约项圈（999）；每件带反应台词与语音 |
| 好感度 | 只能靠商店道具提升（20 硬币 / 点）；20 / 40 / 60 / 80 / 100 解锁 5 段剧情（插图 + 配音） |
| 契约项圈 | 999 硬币、需好感 100；购买播全屏契约动画；可重复购买（`collars` 计数） |
| 重开 | 商店页底部；消耗 1 个契约项圈：五维、PK 进度、好感度、已解锁剧情清零，金币不变（带风险确认弹窗） |
| 背景音乐 | 78 秒循环（内联 Opus 128k），关小游戏后继续播，播放位置记忆；右上角或右键菜单开关 |
| 存档 | `localStorage` 的 `dsh-cat-pet:v1`（硬币 / 好感 / 等级 / 比赛 / 剧情 / 项圈计数 / 设置）；BGM 位置 `dsh-cat-pet:bgm-pos` |

## 安装（DSH 插件）

1. 把本目录（整个 `suzume-dsh-cat-pet/`）放到工作区的 `.plugins/` 下，例如 `<workspace>/.plugins/suzume-dsh-cat-pet`；
2. 在 DSH 的插件管理里安装/启用该本地目录；或者在 profile 的 `cordis.patch.yml` 里 `insert`：

   ```yaml
   - insert:
       - id: cat-pet
         name: '@local/suzume-dsh-cat-pet'
   ```
3. 打开 **设置 → 通用 → 绿猫桌宠** 开关（默认关闭）；
4. 刷新页面。

> 也可以直接用独立版 `.exe` 或安卓版 APK（不需要 DSH）——见 [`standalone/README.md`](standalone/README.md)、[`android/README.md`](android/README.md) 以及仓库的 Releases。

## 独立版（免 DSH）

`standalone/` 目录里有一套 Electron 外壳：加载同一份 `client.js`，做成透明、无边框、置顶、可点击穿透的桌面窗口，托盘可退出。
详细说明与构建方法见 [`standalone/README.md`](standalone/README.md)。

## 安卓版（APK）

`android/` 里是用 Android WebView 包的原生外壳，加载同一份 `client.js`，装到手机就能用（不需要 DSH）。

- App 页：竖屏全屏，长按桌宠 = 右键菜单；直播小游戏带屏幕方向键 D-pad；
- **v1.1.0 起支持悬浮窗模式**：点 App 页左上角「悬浮窗模式」→ 授予「显示在其他应用上层」→ 绿猫真正浮在桌面 / 其它 App 上方（只有绿猫那小块接收触摸，其它照常点下面的 App）；点通知可关闭；
- 安装包见 Releases 的 `GreenCatPet-android-1.1.0.apk`，详细说明与构建方法见 [`android/README.md`](android/README.md)。

## 目录结构

```
dsh-cat-pet/
├─ client.js        全部桌宠 + 小游戏逻辑（含内联素材 / 语音 / BGM / 契约动画）
├─ index.js         DSH Host 插件（开关）
├─ package.json     DSH 插件清单
├─ cordis.patch.yml profile 片段
├─ assets/          图标、5 张剧情插图（png 源图 + webp）
├─ voice/           中文语音 wav（40 条）
├─ voice_en_cnref/  英文语音 wav（40 条）
├─ voice_ja_cnref/  日文语音 wav（40 条）
├─ locale/          插件设置文案（zh / en）
├─ vendor/          schemastery / cosmokit（DSH 插件 SDK 依赖）
├─ standalone/      免 DSH 的 Electron 独立版
├─ android/         安卓版 APK（WebView 外壳 + 构建脚本）
├─ GAME.md          玩法 / 数值 / 素材接入记录
├─ STORY.md         台词定稿（剧情、道具台词、契约台词）
├─ DESIGN.md        桌宠交互设计
└─ ASSETS.md        素材与待办清单
```

## 开发 / 重新内嵌

- 改完 `client.js` 后在 DSH 里重新加载插件（或刷新页面）即可；
- 语音 wav 修改后需要重新压成 Opus 并内嵌进 `VOICE_ZH / VOICE_EN / VOICE_JA`（`client.js` 里三个大对象）；
- `standalone/` 构建：`cd standalone && npm install && npm run build`（见 standalone 的 README）。

## 素材与版权

- 本仓库是**非官方同人作品**；角色「雀宫スズメ / Suzume」、原画、参考声线等版权归原作者所有；
- 游戏内贴纸、插画、道具图、BGM、TTS 语音等由作者收集 / 本地生成，仅作个人学习与兴趣用途，**禁止商用**；
- **代码**以 MIT 许可发布（见 `LICENSE`）；素材**不随 MIT 授权**，若原作者有异议请联系删除；
- 本项目不包含任何第三方音效库：游戏音效刻意留白，仅保留 BGM 与角色语音。
