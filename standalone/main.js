// GreenCatPet · Electron main process (standalone build — no DeepSeek Harness required).
// A transparent, frameless, always-on-top window covering the primary work area. The window
// ignores the mouse by default (clicks pass through to apps below); the renderer turns
// mouse input on only while the pointer is over the pet, its menu, or the mini-game.
const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage } = require('electron')
const path = require('node:path')
const fs = require('node:fs')

if (process.platform === 'win32') app.setAppUserModelId('com.rainbowflows2.greencatpet')
// Let the pet's voice lines start without an explicit user gesture.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

let win = null
let tray = null
let ignoring = true
let logPath = null

function log(...args) {
  try {
    if (logPath === null) logPath = path.join(app.getPath('userData'), 'standalone.log')
    fs.appendFileSync(logPath, new Date().toISOString() + ' ' + args.join(' ') + '\n')
  } catch (e) { /* logging is best effort */ }
}

ipcMain.on('pet-set-ignore', (event, value) => {
  const next = !!value
  if (next === ignoring || win === null) return
  ignoring = next
  if (process.env.GREENCAT_SELFTEST) log('ignore=' + next)
  try { win.setIgnoreMouseEvents(next, { forward: true }) } catch (error) { log('setIgnoreMouseEvents failed: ' + error.message) }
})
ipcMain.on('pet-quit', () => { app.quit() })
ipcMain.on('pet-log', (event, msg) => log('renderer: ' + String(msg)))

function createWindow() {
  const area = screen.getPrimaryDisplay().workArea
  win = new BrowserWindow({
    x: area.x,
    y: area.y,
    width: area.width,
    height: area.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    acceptFirstMouse: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setMenuBarVisibility(false)
  win.setIgnoreMouseEvents(true, { forward: true })
  ignoring = true
  win.loadFile(path.join(__dirname, 'index.html'))
  win.once('ready-to-show', () => { win.showInactive(); log('window ready') })
  win.webContents.on('did-finish-load', () => log('did-finish-load'))
  win.webContents.on('console-message', (event, level, message) => {
    const text = typeof message === 'string' ? message : (event && event.message) || ''
    log('console[' + level + '] ' + text)
  })
  win.webContents.on('did-fail-load', (event, code, desc) => log('did-fail-load ' + code + ' ' + desc))
  win.webContents.on('render-process-gone', (event, details) => log('render-process-gone ' + details.reason))
  win.on('closed', () => { win = null })
  // Optional scripted self-test: GREENCAT_SELFTEST=1 + GREENCAT_SHOT_DIR=<dir>.
  if (process.env.GREENCAT_SELFTEST) {
    win.webContents.once('did-finish-load', async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
      const shot = async (name) => {
        try {
          const image = await win.webContents.capturePage()
          fs.writeFileSync(path.join(process.env.GREENCAT_SHOT_DIR, name), image.toPNG())
        } catch (error) { log('selftest shot error ' + ((error && error.message) || error)) }
      }
      try {
        await sleep(2500)
        await shot('01-initial.png')
        log('selftest menu0 ' + await win.webContents.executeJavaScript(`(() => { const im = document.querySelector('img[alt="绿猫"]'); const menu = im.parentElement.children[2]; return JSON.stringify({ hidden: menu.style.display, items: Array.from(menu.children).map((c) => c.textContent) }) })()`))
        await win.webContents.executeJavaScript(`document.dispatchEvent(new MouseEvent('mousemove', { clientX: 950, clientY: 600, bubbles: true }))`)
        await sleep(400)
        await win.webContents.executeJavaScript(`document.querySelector('img[alt="绿猫"]').dispatchEvent(new MouseEvent('contextmenu', { clientX: 950, clientY: 600, bubbles: true, cancelable: true }))`)
        await sleep(500)
        await shot('02-menu.png')
        log('selftest menu1 ' + await win.webContents.executeJavaScript(`(() => { const im = document.querySelector('img[alt="绿猫"]'); const menu = im.parentElement.children[2]; return JSON.stringify({ hidden: menu.style.display, items: Array.from(menu.children).map((c) => c.textContent) }) })()`))
        await win.webContents.executeJavaScript(`(() => { const im = document.querySelector('img[alt="绿猫"]'); const menu = im.parentElement.children[2]; const it = Array.from(menu.children).find((c) => c.textContent === '小游戏'); if (it) it.click(); return !!it })()`)
        await sleep(900)
        await shot('03-game.png')
        log('selftest game ' + await win.webContents.executeJavaScript(`(() => { const dlg = Array.from(document.querySelectorAll('dialog')).find((d) => d.className.includes('dsh-cat-game')); return JSON.stringify({ open: !!(dlg && dlg.open), tabs: dlg ? Array.from(dlg.querySelectorAll('button[data-tab]')).map((b) => b.textContent) : [] }) })()`))
        await win.webContents.executeJavaScript(`(() => { const dlg = Array.from(document.querySelectorAll('dialog')).find((d) => d.className.includes('dsh-cat-game')); dlg.querySelector('button[data-tab="feed"]').click(); return true })()`)
        await sleep(400)
        await win.webContents.executeJavaScript(`(() => { const dlg = Array.from(document.querySelectorAll('dialog')).find((d) => d.className.includes('dsh-cat-game')); const b = Array.from(dlg.querySelectorAll('button')).find((x) => x.textContent.includes('喂食（')); if (b) b.click(); return !!b })()`)
        await sleep(600)
        await shot('04-feed.png')
        await win.webContents.executeJavaScript(`(() => { const dlg = Array.from(document.querySelectorAll('dialog')).find((d) => d.className.includes('dsh-cat-game')); const b = Array.from(dlg.querySelectorAll('button')).find((x) => x.textContent === '关闭'); if (b) b.click(); return true })()`)
        await sleep(400)
        await shot('05-after-close.png')
      } catch (error) { log('selftest error ' + ((error && error.stack) || error)) }
      app.quit()
    })
  }
  // Optional self-test hook: GREENCAT_CAPTURE=<png path> captures the page and logs DOM info.
  if (process.env.GREENCAT_CAPTURE) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const image = await win.webContents.capturePage()
          fs.writeFileSync(process.env.GREENCAT_CAPTURE, image.toPNG())
          const info = await win.webContents.executeJavaScript(`(() => { const im = document.querySelector('img[alt="绿猫"]'); const r = im ? im.getBoundingClientRect() : null; return JSON.stringify({ body: Array.from(document.body.children).map((e) => e.tagName), pet: r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null, vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio }) })()`)
          log('capture ' + process.env.GREENCAT_CAPTURE + ' ' + info)
        } catch (error) { log('capture error ' + ((error && error.message) || error)) }
        if (process.env.GREENCAT_CAPTURE_QUIT === '1') app.quit()
      }, 2500)
    })
  }
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'))
  tray = new Tray(icon.resize({ width: 16, height: 16 }))
  tray.setToolTip('绿猫桌宠')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示桌宠', click: () => { if (win) { win.showInactive(); win.setIgnoreMouseEvents(true, { forward: true }); ignoring = true } } },
    { type: 'separator' },
    { label: '退出', click: () => { app.quit() } },
  ]))
  tray.on('double-click', () => { if (win) win.showInactive() })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => { if (win) win.showInactive() })
  app.whenReady().then(() => {
    createWindow()
    createTray()
    log('standalone started, packaged=' + app.isPackaged)
  }).catch((error) => log('startup error ' + ((error && error.stack) || error)))
  app.on('window-all-closed', () => { app.quit() })
  app.on('before-quit', () => { log('quitting') })
}
