# 绿猫桌宠 · 安卓版（APK）

同一份 `client.js` + 小游戏，用 Android WebView 套了一层原生外壳，装到手机就能用（不需要 DSH）。
**v1.1.0 起支持「悬浮窗模式」**：桌宠可以真正浮在别的 App / 桌面之上。

- 安装包：`GreenCatPet-android-1.1.2.apk`（仓库 Releases 附件）
- 更新：
  - v1.1.2 —— 修复非悬浮窗（App 页）里拖不动桌宠的问题（给桌宠加 `touch-action:none`，触摸不再被当成滚动手势）；**直播 / PK 小游戏自动切横屏全屏**，退出后回竖屏；
  - v1.1.1 —— 双击桌宠出菜单；小游戏全部可点击操作（点画面控制跑步 / 游泳 / 飞行 / 攀爬），界面提示改为触摸文案；悬浮窗模式触控切换更快更稳
- 包名：`com.rainbowflows2.greencatpet`；versionCode 4 / versionName 1.1.2
- 最低 Android 7.0（minSdk 24），targetSdk 34；竖屏全屏
- 体积约 4 MB（`client.js` 内联素材为主）
- 开源代码 MIT；素材不随 MIT 授权（同仓库根目录的说明）

## 两种模式

### 1) App 页（打开图标就是）
全屏深绿页面 + 桌宠。点一下 → 跳一下 + 台词；**按住拖动 → 移动**（v1.1.2 修复：之前 App 页触摸被浏览器当成滚动手势，拖不动）；**双击 → 右键菜单**（长按约 0.45 秒也行）；
小游戏（喂食 / 直播 / PK / 商店）都在；直播小游戏全程可以点击操作（见下），右下角也保留方向键 D-pad。

### 2) 悬浮窗模式（v1.1.0 新增）—— 真·浮在其他 App 上面
App 页左上角有一个 **「悬浮窗模式」** 小按钮，点它：

1. 首次会跳到系统设置页 → 打开 **允许显示在其他应用上层**（悬浮窗权限），返回；
2. Android 13+ 会再问一次 **通知权限**（让“关闭悬浮窗”的通知能显示；拒绝也能用）；
3. App 页会自己关掉，绿猫就浮在桌面 / 其它 App 上方了。

悬浮时的操作：

| 操作 | 效果 |
|---|---|
| 点一下绿猫 | 跳一下 + 台词 + 语音（同 App 页） |
| 按住拖动 | 把绿猫拖到任意位置（松手回到底部） |
| **双击**（两次点击间隔 < 0.38 秒） | 弹出右键菜单（静音 / 音乐 / 归位 / 恢复默认大小 / 关闭 / 换个心情 / 小游戏 / 玩法 / 语言 / 关于）—— 长按约 0.45 秒也可以 |
| 菜单 / 小游戏 / 剧情 / 契约动画 | 打开时自动变成可触控（全屏可点）；关掉后恢复「只在绿猫身上接收触摸」，其它地方照常点下面的 App |
| 通知栏「绿猫桌宠」 | 点通知 → 打开 App 页（会停止悬浮窗）；「关闭悬浮窗」按钮 → 直接关掉 |

实现方式：一个全屏透明 WebView 悬浮窗（默认 `FLAG_NOT_TOUCHABLE` 穿透），外加一个贴在绿猫身上的小触摸窗；
拍一下 / 拖动 / 长按都由小触摸窗转成 pointer 事件派发进页面。页面报告“菜单或弹窗打开了”时，
把 WebView 窗口切成可触控并移除小触摸窗；关掉后再切回穿透。只有绿猫（和打开的菜单）会拦截触摸，其余屏幕照常操作。

> 提示：开回 App 页会退出悬浮窗模式（避免同时出现两只猫）；再从「悬浮窗模式」按钮进入即可。
> 旋转屏幕 / 折叠屏切换未专门适配（竖屏为主）。

## 小游戏 · 全程点击操作（v1.1.1）

直播（训练）的 4 个项目都不需要键盘：

| 项目 | 操作 |
|---|---|
| 跑步 | 点画面开始；之后**点画面 = 跳跃** |
| 游泳 | 点画面开始；**点画面上半屏 = 上浮，下半屏 = 下潜**（按住持续） |
| 飞行 | 点画面开始；**点画面上半屏 = 上升，下半屏 = 下降**（按住持续） |
| 攀爬 | 点画面开始；**点画面左半屏 = 跳左壁，右半屏 = 跳右壁** |

- 也可以继续用右下角的 **D-pad 方向键**（▲▼◀▶）。
- 喂食 / 商店 / PK / 剧情 / 契约 / 重开确认 / 关闭：都是普通按钮，点就行（PK 自动跑，无需操作）。
- 画面上的提示文字也改成了点击版（「轻点画面开始」「轻点画面跳跃…」等）。
- **横屏全屏**：进入直播（训练）或 PK 比赛时，App 页会自动转成横屏并用满整屏（v1.1.2）；结束后或点「关闭」回到竖屏。悬浮窗模式的画面跟随底层 App 的方向，不会自己转屏。

## 权限

| 权限 | 用途 |
|---|---|
| `SYSTEM_ALERT_WINDOW` | 悬浮窗（显示在其他应用上层）——系统设置里手动开关 |
| `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_SPECIAL_USE` | 悬浮窗运行时保持在前台服务里，不被系统杀 |
| `POST_NOTIFICATIONS` | 显示「绿猫桌宠」前台服务通知（Android 13+ 运行时授权） |

除此之外不联网、不读文件、不申请其它权限。

## 与桌面版的差别

- 手机上的悬浮窗只覆盖绿猫一小块区域，**其余屏幕照常可用**；桌面版的「透明整窗 + 点击穿透」机制类似但实现不同；
- 长按桌宠替代桌面右键；直播小游戏的方向键由屏幕上的 D-pad 替代键盘；
- 玩法、数值、素材、三语配音、BGM、存档结构（`localStorage` 键）与 DSH 版一致（手机内 App 页与悬浮窗共享同一份存档）；
- 悬浮窗与 App 内页面共用同一个 WebView 数据目录（同一份 `localStorage`）。

## 自己构建

不需要 Gradle。`build.py` 直接走 `aapt2 → javac → d8 → zipalign → apksigner`，
输出名按 `AndroidManifest.xml` 的 `versionName` 自动生成：

```powershell
# 需要：Android SDK（platforms;android-34 + build-tools;34.0.0），JDK 17 在 PATH
$env:ANDROID_HOME = "C:\path\to\android-sdk"
python android\build.py
```

- 产物：`android/build/GreenCatPet-android-1.1.0.apk`
- 脚本会把 `../client.js`、`../standalone/shim.js`、`../standalone/boot.js` 和本目录 `www/` 下的
  `index.html` / `mobile.js` 复制进 `app/src/main/assets/www/` 再打包；
- 签名用 `keystore/greencat.keystore`（store/key 密码 `greencat`，自签名开发密钥）。
  同一台手机升级安装需要同一个签名；换签名须先卸载旧版。
- 若 `d8.bat` 报 `NullPointerException ... String.length()`：JDK 25 跑 d8 会这样，换 JDK 17 即可。

## 源码结构

```
android/
├─ app/src/main/AndroidManifest.xml          清单：包名 / 权限 / 悬浮窗 Service / 竖屏
├─ app/src/main/java/.../MainActivity.java   App 页 WebView、悬浮窗权限流程、「悬浮窗模式」桥接
├─ app/src/main/java/.../OverlayService.java 悬浮窗前台服务：透明 WebView + 小触摸窗 + 触控切换
├─ app/src/main/res/                         应用图标 / 通知小图标 / 应用名
├─ www/index.html                            页面（深绿背景 + 引入脚本）
├─ www/mobile.js                             手机适配：长按菜单、D-pad、文案替换、悬浮状态上报
├─ keystore/greencat.keystore                签名密钥（自签名）
├─ build.py                                  构建脚本
└─ build/                                    构建产物（已 gitignore）
```
