# 绿猫桌宠 · 安卓版（APK）

同一份 `client.js` + 小游戏，用 Android WebView 套了一层原生外壳，装到手机就能用（不需要 DSH）。

- 安装包：`GreenCatPet-android-1.0.0.apk`（仓库 Releases 附件）
- 包名：`com.rainbowflows2.greencatpet`；版本 1.0.0
- 最低 Android 7.0（minSdk 24），targetSdk 34；竖屏、全屏沉浸式
- 体积约 4 MB（`client.js` 内联素材为主）
- 开源代码 MIT；素材不随 MIT 授权（同仓库根目录的说明）

## 怎么用

1. 下载 APK 传到手机 → 点开安装（允许「安装未知来源应用」）。
2. 打开「绿猫桌宠」：深绿背景上出现绿猫，默认在右下角。
3. **点一下** 桌宠 → 跳一下 + 台词；**拖动** 移动；**长按** 约 0.55 秒 → 弹出和桌面版一样的右键菜单
   （静音 / 音乐 / 归位 / 恢复默认大小 / 关闭 / 换个心情 / 小游戏 / 玩法 / 语言 / 关于）。
4. 小游戏里同样有 喂食 / 直播 / PK / 商店；直播页的 4 个项目：
   - 点画面开始（原来的「按空格键开始」在手机上是「轻点画面开始」）
   - 右下角出现 **方向键 D-pad**：跑步 ↑；游泳 ↑↓；飞行 ↑↓；攀爬 ←→
5. 手机返回键：小游戏打开时先关闭小游戏，再按一次才退出应用。
6. 存档在 WebView 的 localStorage（App 数据里），与 DSH 版 / 独立 .exe 版互不相通；卸载即清空。

## 与桌面版的差别

- 不是悬浮窗（不会浮在别的 App 上面）：点开 App 后是一个全屏页面，背景是深绿渐变；
- 桌面版的「透明 / 置顶 / 点击穿透」在手机上不适用；
- 长按桌宠替代桌面右键；小游戏里的方向键由屏幕上的 D-pad 替代键盘；
- 其余玩法、数值、素材、三语配音、BGM、存档结构（`localStorage` 键）与 DSH 版一致。

## 自己构建

不需要 Gradle。`build.py` 直接走 `aapt2 → javac → d8 → zipalign → apksigner`：

```powershell
# 需要：Android SDK（platforms;android-34 + build-tools;34.0.0），JDK 17 在 PATH
$env:ANDROID_HOME = "C:\path\to\android-sdk"
python android\build.py
```

- 产物：`android/build/GreenCatPet-android-1.0.0.apk`
- 脚本会把 `../client.js`、`../standalone/shim.js`、`../standalone/boot.js` 和本目录 `www/` 下的
  `index.html` / `mobile.js` 复制进 `app/src/main/assets/www/` 再打包；
- 签名用 `keystore/greencat.keystore`（store/key 密码 `greencat`，自签名开发密钥）。
  同一台手机升级安装时需要同一个签名；换签名须先卸载旧版。
- 若 `d8.bat` 报 `NullPointerException ... String.length()`：用 JDK 25 跑 d8 会这样，换 JDK 17 即可。

## 源码结构

```
android/
├─ app/src/main/AndroidManifest.xml          清单（包名 / 名称 / 版本 / 竖屏）
├─ app/src/main/java/.../MainActivity.java   WebView 外壳、沉浸式全屏、返回键处理
├─ app/src/main/res/                         应用图标 + 应用名
├─ www/index.html                            页面（深绿背景 + 引入脚本）
├─ www/mobile.js                             手机适配：长按菜单、D-pad、文案替换
├─ keystore/greencat.keystore                签名密钥（自签名）
├─ build.py                                  构建脚本
└─ build/                                    构建产物（已 gitignore）
```
