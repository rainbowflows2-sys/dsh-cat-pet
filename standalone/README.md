# 绿猫桌宠 · 独立版（免 DSH 的桌面 .exe）

用 Electron 把**同一份 `client.js`** 装进一个透明、无边框、置顶的桌面窗口里，不依赖 DeepSeek Harness 也能跑。
右键菜单、点击台词配音、拖动 / 改大小、小游戏（喂食 / 直播 / PK / 商店 / 好感剧情 / 契约）、BGM 全部照旧。

![独立版 · 右键菜单](screenshot-menu.png)

![独立版 · 小游戏](screenshot-game.png)

## 下载即用

1. 到仓库的 [Releases](../../releases) 下载 `GreenCatPet-1.0.0-win32-x64.zip`；
2. 解压到任意目录；
3. 双击 `GreenCatPet.exe`。

- 首次运行如果弹出 Windows SmartScreen（未签名）：点「更多信息 → 仍要运行」。
- 窗口是**整块工作区大小的透明置顶层**，鼠标在桌宠、菜单和游戏面板之外会**穿透**到下面的窗口，不影响正常使用。
- 托盘（右下角小图标）右键：**显示桌宠 / 退出**。桌宠右键菜单里的「关闭」只是隐藏 60 秒，不是退出。
- 独立版有自己的存档（`%APPDATA%\green-cat-pet-standalone` 下的 localStorage），**与 DSH 里的进度不互通**，首次启动是全新存档（硬币 0 / 等级 0）。
- 不包含任何音效（游戏音效刻意留白）；BGM 与角色语音已内联在 `client.js` 里。

## 实现

```
standalone/
├─ main.js            Electron 主进程：透明无边框置顶窗口、点击穿透切换、托盘、单实例、自测钩子
├─ preload.js         contextBridge：greenCatHost.setIgnore / quit / log
├─ index.html         透明页面，依次加载 shim.js → pet-client.js → boot.js
├─ shim.js            window.__ModuleLoader__.load 的最小实现
├─ boot.js            React / ctx.configForms / ctx.slots 的最小垫片 → 调 client.js 的 apply(ctx)；
│                     并用 elementFromPoint 判断指针是否在桌宠/菜单/游戏上 → 切换点击穿透
├─ build-client.mjs   把 ../client.js 复制成 pet-client.js（不提交进 git）
├─ assets/            icon.png / icon.ico（复制自 ../assets/icon.png）
└─ package.json       electron + electron-builder 配置
```

关键点：

- **复用插件代码**：`boot.js` 提供 DSH 侧的最小环境（`__ModuleLoader__`、`React.createElement/useState`、`configForms` 恒 enabled、slots/locale 空实现、`ctx.effect` 立即执行），然后 `plugin.apply(ctx)` 直接挂出桌宠与小游戏，**没有重写 UI**。
- **点击穿透**：窗口默认 `setIgnoreMouseEvents(true, { forward: true })`；渲染器在 `mousemove` 时用 `document.elementFromPoint` 判断指针下是否有真实元素（桌宠 img / 菜单 / 对话框 / 游戏画布），有则 IPC 让主进程 `setIgnoreMouseEvents(false)`，离开后恢复穿透。点下面其它应用窗口正常。
- **透明**：`transparent: true, frame: false, backgroundColor: '#00000000'`，页面 `html,body { background: transparent }`。
- **置顶**：`setAlwaysOnTop(true, 'screen-saver')`，`skipTaskbar: true`（不占任务栏，靠托盘退出）。

## 开发 / 构建

```powershell
cd standalone
npm install            # electron + electron-builder
npm run stage          # 复制 ../client.js → ./pet-client.js
npm start              # 本地跑起来
npm run dist           # electron-builder 打 portable 单文件 exe → dist/
```

> 注：本机（Windows 11 26100+）跑 npm 下载的 electron 41/45 会 0xC0000005 崩溃，所以**GitHub Release 里的 zip 是用本机 DSH 自带的 Electron 运行时**（`resources/app` 方式）组装的：复制 Electron 运行时文件 + 把 `assets/icon.png` 等放进 `resources/app/` + 把 exe 改名成 `GreenCatPet.exe`。
> 在普通 Windows 10/11 上，`npm run dist` 生成的 portable exe 应该能直接跑（如果不行，就采用同样的「Electron 运行时 + resources/app」方式）。

### 自测钩子（环境变量，正常使用不需要）

- `GREENCAT_CAPTURE=<png 路径>`：加载 2.5 秒后 `webContents.capturePage()` 存一张 PNG，并在日志里记 DOM 信息（`GREENCAT_CAPTURE_QUIT=1` 时截图后退出）。
- `GREENCAT_SELFTEST=1` + `GREENCAT_SHOT_DIR=<目录>`：脚本化走一遍 —— 初始画面 → 右键菜单 → 打开小游戏 → 喂食 → 关闭，每一步截图，然后退出。

日志：`%APPDATA%\green-cat-pet-standalone\standalone.log`。

## 已知限制

- 只在**主显示器**的工作区；多显示器不跟随。
- 未签名 → SmartScreen 提示。
- 没有开机自启（可把自己的快捷方式放到 `shell:startup`）。
- 语音 / BGM 播放依赖系统音频输出；静音开关与 DSH 版一致（右键「静音」）。
