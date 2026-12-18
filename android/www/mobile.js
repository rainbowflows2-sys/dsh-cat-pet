(function () {
  'use strict'
  // Mobile extras for the Android WebView build: long-press menu + on-screen D-pad for trainings.

  // ---- 1) Long-press the pet => same menu as desktop right-click ----
  let pressTimer = null
  let pressX = 0
  let pressY = 0
  const findPet = (t) => (t && t.closest) ? t.closest('img[alt="绿猫"]') : null
  /** Replaced in overlay mode (section 4): recompute interactive/touch state right away. */
  let reportNow = () => {}

  // System-bar insets from the overlay service (CSS px) -> CSS variables used by the dialog padding.
  window.__androidInsets = function (t, r, b, l) {
    const s = document.documentElement.style
    s.setProperty('--gc-inset-top', (Number(t) || 0) + 'px')
    s.setProperty('--gc-inset-right', (Number(r) || 0) + 'px')
    s.setProperty('--gc-inset-bottom', (Number(b) || 0) + 'px')
    s.setProperty('--gc-inset-left', (Number(l) || 0) + 'px')
  }

  // Called by the overlay service when the hardware Back key is pressed or the window loses focus.
  window.__androidBack = function () {
    try {
      const d = document.querySelector('dialog.dsh-cat-game')
      if (d && d.open) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        window.setTimeout(reportNow, 40)
        return true
      }
      const img = document.querySelector('img[alt="绿猫"]')
      const wrap = img && img.parentElement
      if (wrap && wrap.children[2]) {
        const menu = wrap.children[2]
        if (getComputedStyle(menu).display !== 'none' && (menu.innerText || '').trim()) {
          document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 1, clientY: 1 }))
          window.setTimeout(reportNow, 40)
          return true
        }
      }
    } catch (err) { /* ignore */ }
    return false
  }

  // ---- 0) Real-touch dragging: the pet must not be treated as a scroll gesture ----
  const applyTouchAction = () => {
    const img = document.querySelector('img[alt="绿猫"]')
    if (!img) return false
    img.style.touchAction = 'none'
    const wrap = img.parentElement
    if (wrap) {
      wrap.style.touchAction = 'none'
      for (const c of wrap.children) { if (c.style) c.style.touchAction = 'none' }
    }
    return true
  }
  if (!applyTouchAction()) {
    const ta = window.setInterval(() => { if (applyTouchAction()) window.clearInterval(ta) }, 200)
  }

  /** Open the right-click menu at (x, y) — used by long-press and double-tap. */
  const openMenuFromPet = (target, x, y) => {
    const img = findPet(target)
    if (!img) return
    const wrap = img.parentElement
    // a speech bubble would overlap the menu: hide it while the menu is up
    if (wrap && wrap.children[1]) wrap.children[1].style.display = 'none'
    img.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }))
    try { if (navigator.vibrate) navigator.vibrate(15) } catch (_) { /* ignore */ }
    window.setTimeout(reportNow, 0)
    window.setTimeout(reportNow, 120)
  }

  document.addEventListener('pointerdown', (e) => {
    if (!findPet(e.target)) return
    pressX = e.clientX
    pressY = e.clientY
    if (pressTimer) clearTimeout(pressTimer)
    pressTimer = setTimeout(() => {
      pressTimer = null
      openMenuFromPet(e.target, pressX, pressY)
    }, 450)
  }, true)
  const cancelPress = () => { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null } }
  document.addEventListener('pointerup', cancelPress, true)
  document.addEventListener('pointercancel', cancelPress, true)
  document.addEventListener('pointermove', (e) => {
    if (pressTimer && (Math.abs(e.clientX - pressX) > 12 || Math.abs(e.clientY - pressY) > 12)) cancelPress()
  }, true)

  // ---- 1b) Double-tap the pet => menu (easier than holding on a phone) ----
  let lastTapAt = 0
  let lastTapX = 0
  let lastTapY = 0
  document.addEventListener('pointerdown', (e) => {
    if (!findPet(e.target)) return
    const now = Date.now()
    if (now - lastTapAt < 380 && Math.abs(e.clientX - lastTapX) < 36 && Math.abs(e.clientY - lastTapY) < 36) {
      // second tap of a double-tap: swallow it so the single-tap "poke" doesn't fire again
      e.stopPropagation()
      e.preventDefault()
      cancelPress()
      lastTapAt = 0
      openMenuFromPet(e.target, e.clientX, e.clientY)
      return
    }
    lastTapAt = now
    lastTapX = e.clientX
    lastTapY = e.clientY
  }, true)

  // ---- 2) On-screen D-pad (arrow keys) shown while the mini-game canvas is visible ----
  const pad = document.createElement('div')
  pad.id = 'gc-dpad'
  pad.style.cssText = [
    'position:fixed', 'right:14px', 'bottom:22px', 'z-index:2147483600', 'display:none',
    'grid-template-columns:repeat(3,52px)', 'grid-template-rows:repeat(2,52px)', 'gap:6px',
    'touch-action:none', 'user-select:none', '-webkit-user-select:none',
  ].join(';')

  const sendKey = (type, key) => {
    window.dispatchEvent(new KeyboardEvent(type, { key: key, code: key, bubbles: true, cancelable: true }))
  }
  const makeButton = (key, label, col, row) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.style.cssText = [
      'grid-column:' + col, 'grid-row:' + row, 'width:52px', 'height:52px', 'padding:0',
      'border-radius:14px', 'border:1px solid rgba(200,255,216,.55)',
      'background:rgba(15,59,46,.82)', 'color:#C8FFD8', 'font-size:20px', 'line-height:52px',
      'text-align:center', 'touch-action:none', 'user-select:none', '-webkit-user-select:none',
      '-webkit-tap-highlight-color:transparent',
    ].join(';')
    const down = (e) => {
      e.preventDefault()
      e.stopPropagation()
      b.style.background = 'rgba(200,255,216,.4)'
      sendKey('keydown', key)
    }
    const up = (e) => {
      e.preventDefault()
      b.style.background = 'rgba(15,59,46,.82)'
      sendKey('keyup', key)
    }
    b.addEventListener('pointerdown', down)
    b.addEventListener('pointerup', up)
    b.addEventListener('pointercancel', up)
    b.addEventListener('pointerleave', up)
    b.addEventListener('contextmenu', (e) => e.preventDefault())
    pad.append(b)
  }
  makeButton('ArrowUp', '▲', 2, 1)
  makeButton('ArrowLeft', '◀', 1, 2)
  makeButton('ArrowDown', '▼', 2, 2)
  makeButton('ArrowRight', '▶', 3, 2)

  // ---- 2b) "横屏：开/关" option for the train / PK games (persisted in localStorage) ----
  const LS_LANDSCAPE = 'dsh-cat-pet:landscape-fullscreen'
  let landscapeOn = true
  try { if (localStorage.getItem(LS_LANDSCAPE) === '0') landscapeOn = false } catch (err) { /* ignore */ }
  const saveLandscape = () => { try { localStorage.setItem(LS_LANDSCAPE, landscapeOn ? '1' : '0') } catch (err) { /* ignore */ } }
  const LS_FULLSCREEN = 'dsh-cat-pet:game-fullscreen'
  let fullscreenOn = false
  try { if (localStorage.getItem(LS_FULLSCREEN) === '1') fullscreenOn = true } catch (err) { /* ignore */ }
  const saveFullscreen = () => { try { localStorage.setItem(LS_FULLSCREEN, fullscreenOn ? '1' : '0') } catch (err) { /* ignore */ } }
  function ensureLandscapeToggle(dlg) {
    if (!dlg || !dlg.open) return
    let btn = document.getElementById('gc-landscape-toggle')
    if (btn) {
      const label = '横屏：' + (landscapeOn ? '开' : '关')
      if (btn.textContent !== label) btn.textContent = label
      const fsb = document.getElementById('gc-fullscreen-toggle')
      if (fsb) {
        const fl = '全屏：' + (fullscreenOn ? '开' : '关')
        if (fsb.textContent !== fl) fsb.textContent = fl
      }
      return
    }
    const panel = dlg.firstElementChild
    const header = panel && panel.children && panel.children[0]
    if (!header) return
    btn = document.createElement('button')
    btn.id = 'gc-landscape-toggle'
    btn.type = 'button'
    btn.textContent = '横屏：' + (landscapeOn ? '开' : '关')
    btn.style.cssText = 'border:1px solid rgba(200,255,216,.35);background:rgba(255,255,255,.06);color:#C8FFD8;font-size:13px;line-height:18px;padding:6px 12px;border-radius:8px;cursor:pointer;white-space:nowrap'
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()
      landscapeOn = !landscapeOn
      saveLandscape()
      btn.textContent = '横屏：' + (landscapeOn ? '开' : '关')
      tick()
    })
    const closeBtn = Array.from(header.querySelectorAll('button')).find((b) => (b.innerText || '').trim() === '关闭')
    if (closeBtn && closeBtn.parentElement === header) header.insertBefore(btn, closeBtn)
    else header.appendChild(btn)

    const fsb = document.createElement('button')
    fsb.id = 'gc-fullscreen-toggle'
    fsb.type = 'button'
    fsb.textContent = '全屏：' + (fullscreenOn ? '开' : '关')
    fsb.style.cssText = 'border:1px solid rgba(200,255,216,.35);background:rgba(255,255,255,.06);color:#C8FFD8;font-size:13px;line-height:18px;padding:6px 12px;border-radius:8px;cursor:pointer;white-space:nowrap'
    fsb.addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()
      fullscreenOn = !fullscreenOn
      saveFullscreen()
      fsb.textContent = '全屏：' + (fullscreenOn ? '开' : '关')
      tick()
    })
    if (closeBtn && closeBtn.parentElement === header) header.insertBefore(fsb, closeBtn)
    else header.appendChild(fsb)
  }

  window.__gcEnsureToggle = ensureLandscapeToggle

  const tick = () => {
    const dlg = document.querySelector('dialog.dsh-cat-game')
    if (!dlg) { pad.style.display = 'none'; return }
    if (pad.parentElement !== dlg) dlg.appendChild(pad)
    const canvas = dlg.querySelector('canvas')
    const visible = !!(dlg.open && canvas && canvas.getBoundingClientRect().width > 0)
    pad.style.display = visible ? 'grid' : 'none'
    const isOverlayNow = /[?&]overlay=1/.test(location.search || '')
    // 全屏 mode: the canvas covers the whole screen (all chrome hidden).
    // 悬浮窗 mode: in the floating-overlay page the game is a floating window (no rotation).
    const wantFull = visible && fullscreenOn
    const wantLandscape = visible && landscapeOn
    dlg.classList.toggle('gc-full', wantFull)
    dlg.classList.toggle('gc-win', isOverlayNow && !wantFull)
    dlg.classList.toggle('gc-rot', isOverlayNow && wantLandscape && wantFull)
    const ab = window.androidBridge
    if (ab && typeof ab.setGameScreen === 'function') {
      if (wantLandscape !== lastGameScreen) {
        lastGameScreen = wantLandscape
        try { ab.setGameScreen(wantLandscape ? '1' : '0') } catch (err) { /* ignore */ }
      }
    }
    try { ensureLandscapeToggle(dlg) } catch (err) { /* ignore */ }
  }
  let lastGameScreen = null
  window.setInterval(tick, 300)
  tick()

  // Suppress the WebView's own long-press context menu everywhere except on the pet.
  document.addEventListener('contextmenu', (e) => {
    if (!findPet(e.target)) e.preventDefault()
  })

  // ---- 3) On a phone there is no space bar: reword the canvas prompt "按 空格键 开始" ----
  const origFillText = CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
    if (typeof text === 'string') {
      text = text
        .replace('按 空格键 开始', '轻点画面开始')
        .replace('Press SPACE to start', 'Tap to start')
        .replace('スペースキーで開始', 'タップで開始')
        .replace('↑ 跳跃，跳过滚来的障碍。', '轻点画面跳跃，跳过滚来的障碍。')
        .replace('↑ 上浮，↓ 下潜，躲开漂浮物。', '点画面上半屏上浮，下半屏下潜，躲开漂浮物。')
        .replace('↑ 上升，↓ 下降，穿过柱子之间的缝隙。', '点画面上半屏上升，下半屏下降，穿过柱子之间的缝隙。')
        .replace('← 跳左壁，→ 跳右壁（换壁要一点时间），躲开岩壁上的障碍。', '点画面左半屏跳左壁，右半屏跳右壁（换壁要一点时间），躲开岩壁上的障碍。')
        .replace('↑ Jump over the rolling obstacles.', 'Tap to jump over the rolling obstacles.')
        .replace('↑ Up, ↓ Down to dodge the floating obstacles.', 'Tap the upper half to go up, the lower half to go down, to dodge the floating obstacles.')
        .replace('↑ Up, ↓ Down to slip through the pillar gaps.', 'Tap the upper half to go up, the lower half to go down, to slip through the pillar gaps.')
        .replace('← Leap to the left wall, → right wall (it takes a moment). Avoid the wall obstacles.', 'Tap the left half to leap to the left wall, the right half for the right wall (it takes a moment). Avoid the wall obstacles.')
        .replace('↑ ジャンプで転がってくる障害物を越える。', '画面タップでジャンプして転がってくる障害物を越える。')
        .replace('↑ 浮上 / ↓ 潜行で漂う障害物を避ける。', '画面の上半分タップで浮上、下半分タップで潜行して漂う障害物を避ける。')
        .replace('↑ 上昇 / ↓ 下降で柱の隙間を通る。', '画面の上半分タップで上昇、下半分タップで下降して柱の隙間を通る。')
        .replace('← 左の壁へ / → 右の壁へ（移動に少し時間がかかる）。壁の障害物を避ける。', '画面の左半分タップで左の壁へ、右半分タップで右の壁へ（移動に少し時間がかかる）。壁の障害物を避ける。')
    }
    // NOTE: 'use strict' means `arguments` is not aliased to `text`, so pass the replaced text explicitly.
    if (arguments.length >= 4) return origFillText.call(this, text, x, y, maxWidth)
    return origFillText.call(this, text, x, y)
  }

  // ---- 4) Android overlay bridge: report interactive state + pet rect ----
  const bridge = window.androidBridge
  const overlayPage = /[?&]overlay=1/.test(location.search || '')
  if (overlayPage) {
    // floating mode: the WebView window must be fully transparent
    document.documentElement.classList.add('gc-overlay')
    document.documentElement.style.background = 'transparent'
    document.documentElement.style.backgroundColor = 'transparent'
    document.body.style.background = 'transparent'
    document.body.style.backgroundColor = 'transparent'
  }

  // Synthetic pointer events coming from the overlay touch-pad window.
  let padDownAt = 0
  let padDownX = 0
  let padDownY = 0
  let padMoved = false
  window.__androidPointer = function (type, x, y) {
    const names = { down: 'pointerdown', move: 'pointermove', up: 'pointerup', cancel: 'pointerup' }
    const evName = names[type]
    if (!evName) return
    const el = document.elementFromPoint(x, y) || document.body
    el.dispatchEvent(new PointerEvent(evName, {
      bubbles: true, cancelable: true,
      clientX: x, clientY: y,
      pointerId: 101, pointerType: 'touch', isPrimary: true,
      button: 0, buttons: type === 'up' || type === 'cancel' ? 0 : 1,
    }))
    if (type === 'down') {
      padDownAt = Date.now(); padDownX = x; padDownY = y; padMoved = false
    } else if (type === 'move') {
      if (Math.abs(x - padDownX) + Math.abs(y - padDownY) > 14) padMoved = true
    } else if (type === 'up') {
      // The touch-pad only sends pointer events; synthesize the click a real tap would produce.
      if (!padMoved && Date.now() - padDownAt < 600) {
        const t = document.elementFromPoint(x, y) || el
        try {
          t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }))
        } catch (err) { /* ignore */ }
      }
    }
  }

  if (bridge && overlayPage) {
    const petImg = () => document.querySelector('img[alt="绿猫"]')
    const isFullInteraction = () => {
      const dlg = document.querySelector('dialog.dsh-cat-game')
      if (dlg && dlg.open) return true
      if (document.querySelector('.dsh-contract-shade, .dsh-restart-shade')) return true
      const img = petImg()
      const wrap = img && img.parentElement
      if (wrap && wrap.children[2]) {
        const menu = wrap.children[2]
        if (getComputedStyle(menu).display !== 'none' && (menu.innerText || '').trim()) return true
      }
      return false
    }
    let lastFull = null
    let lastRect = ''
    reportNow = () => {
      try {
        const full = isFullInteraction()
        if (full !== lastFull && typeof bridge.setInteractive === 'function') {
          lastFull = full
          bridge.setInteractive(full ? '1' : '0')
        }
        const img = petImg()
        if (img && typeof bridge.setPetRect === 'function') {
          const r = img.getBoundingClientRect()
          const key = Math.round(r.x) + ',' + Math.round(r.y) + ',' + Math.round(r.width) + ',' + Math.round(r.height)
          if (key !== lastRect) {
            lastRect = key
            bridge.setPetRect(Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height))
          }
        }
      } catch (err) { /* bridge unavailable */ }
    }
    window.setInterval(reportNow, 250)
    // fast paths: react right after the events that change state (menu/dialog open or close)
    document.addEventListener('contextmenu', () => window.setTimeout(reportNow, 0), true)
    document.addEventListener('click', () => window.setTimeout(reportNow, 40), true)
    document.addEventListener('pointerup', () => window.setTimeout(reportNow, 40), true)
    reportNow()
  }

  // ---- 5) "悬浮窗模式" chip (in-app page only) ----
  if (bridge && !overlayPage && bridge.startOverlay) {
    const chip = document.createElement('button')
    chip.id = 'gc-overlay-chip'
    chip.type = 'button'
    chip.style.cssText = [
      'position:fixed', 'left:12px', 'top:12px', 'z-index:2147483647',
      'padding:8px 12px', 'border-radius:999px',
      'border:1px solid rgba(200,255,216,.55)', 'background:rgba(15,59,46,.86)',
      'color:#C8FFD8', 'font-size:13px', 'line-height:1.2', 'white-space:nowrap',
      'cursor:pointer', 'touch-action:manipulation', '-webkit-tap-highlight-color:transparent',
    ].join(';')
    let overlayRunning = false
    const updateChip = () => {
      try {
        overlayRunning = typeof bridge.isOverlayRunning === 'function' ? !!bridge.isOverlayRunning() : false
      } catch (err) { overlayRunning = false }
      chip.textContent = overlayRunning ? '关闭悬浮窗' : '悬浮窗模式'
    }
    chip.addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()
      updateChip()
      try {
        if (overlayRunning) bridge.stopOverlay(); else bridge.startOverlay()
      } catch (err) { /* ignore */ }
      setTimeout(updateChip, 500)
    })
    document.body.appendChild(chip)
    updateChip()
    window.setInterval(updateChip, 1500)
  }

  // ---- 6) Tap-to-play: tap the game canvas instead of using keyboard arrows ----
  const CANVAS_SPORTS = ['run', 'swim', 'fly', 'climb']
  let trainingSport = 'run'
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('button') : null
    if (!btn) return
    if ((btn.innerText || '').trim() !== '开始直播') return
    const all = Array.from(document.querySelectorAll('dialog.dsh-cat-game button')).filter((b) => (b.innerText || '').trim() === '开始直播')
    const idx = all.indexOf(btn)
    if (idx >= 0 && idx < CANVAS_SPORTS.length) trainingSport = CANVAS_SPORTS[idx]
    window.setTimeout(reportNow, 60)
  }, true)

  let heldArrows = []
  const releaseArrows = () => {
    for (const k of heldArrows) sendKey('keyup', k)
    heldArrows = []
  }
  document.addEventListener('pointerdown', (e) => {
    const c = e.target
    if (!c || c.tagName !== 'CANVAS' || !c.closest || !c.closest('dialog.dsh-cat-game')) return
    const r = c.getBoundingClientRect()
    if (r.width <= 0) return
    const w = c.clientWidth || r.width
    const h = c.clientHeight || r.height
    // Overlay landscape rotates the dialog 90° clockwise: map screen -> canvas local coordinates by hand.
    const dlgEl = c.closest ? c.closest('dialog.dsh-cat-game') : null
    const rotated = !!(dlgEl && dlgEl.classList.contains('gc-rot'))
    const x = rotated ? (e.clientY - r.top) : (e.clientX - r.left)
    const y = rotated ? (r.right - e.clientX) : (e.clientY - r.top)
    const keys = []
    if (trainingSport === 'run') keys.push('ArrowUp')
    else if (trainingSport === 'climb') keys.push(x < w / 2 ? 'ArrowLeft' : 'ArrowRight')
    else keys.push(y < h / 2 ? 'ArrowUp' : 'ArrowDown')
    for (const k of keys) sendKey('keydown', k)
    heldArrows = keys
  }, true)
  document.addEventListener('pointerup', releaseArrows, true)
  document.addEventListener('pointercancel', releaseArrows, true)
})()
